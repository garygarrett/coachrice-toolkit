import { authFetch } from '../../lib/authFetch'
import { useState, useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import Layout from '../../components/Layout'
import LoadingBar from '../../components/LoadingBar'

const EXAM_LENGTH = 10

function pickQuestions(allQuestions) {
  const byCompetency = {}
  for (const q of allQuestions) {
    if (!byCompetency[q.competency]) byCompetency[q.competency] = []
    byCompetency[q.competency].push(q)
  }

  const selected = []
  const usedIds = new Set()

  for (const group of Object.values(byCompetency)) {
    const pick = group[Math.floor(Math.random() * group.length)]
    selected.push(pick)
    usedIds.add(pick.id)
  }

  const remaining = allQuestions.filter(q => !usedIds.has(q.id))
  while (selected.length < EXAM_LENGTH && remaining.length > 0) {
    const idx = Math.floor(Math.random() * remaining.length)
    selected.push(remaining.splice(idx, 1)[0])
  }

  return selected.sort(() => Math.random() - 0.5)
}

function proficiencyLabel(pct) {
  if (pct === 100) return { label: 'Exceeding', color: 'var(--cr-success)', bg: 'var(--cr-tint-success)' }
  if (pct >= 75)   return { label: 'Meeting',   color: 'var(--cr-text-blue)', bg: 'var(--cr-tint-blue)' }
  if (pct >= 50)   return { label: 'Approaching', color: 'var(--cr-text-orange)', bg: 'var(--cr-tint-orange)' }
  return                   { label: 'Developing', color: 'var(--cr-text-red)', bg: 'var(--cr-tint-red)' }
}

const CONTENT_DEFAULTS = {
  exam_start_badge:    '',
  exam_start_title:    '',
  exam_start_subtitle: '',
  exam_start_info_1:   '',
  exam_start_info_2:   '',
  exam_start_info_3:   '',
  theme_primary_color: 'var(--cr-ink)',
  theme_page_bg:       'var(--cr-soft)',
  theme_font_family:   'system-ui, -apple-system, sans-serif',
}

export default function Exam() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [allQuestions, setAllQuestions] = useState([])
  const [loadingBank, setLoadingBank] = useState(true)
  const [phase, setPhase] = useState('start') // 'start' | 'quiz' | 'results'
  const [questions, setQuestions] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [results, setResults] = useState(null)
  const [content, setContent] = useState(CONTENT_DEFAULTS)
  const [contentLoaded, setContentLoaded] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Load question bank and start-screen content from Supabase on mount
  useEffect(() => {
    supabase
      .from('questions')
      .select('*')
      .eq('is_active', true)
      .then(({ data }) => {
        if (data) setAllQuestions(data)
        setLoadingBank(false)
      })

    supabase
      .from('site_content')
      .select('key, value')
      .in('key', Object.keys(CONTENT_DEFAULTS))
      .then(({ data }) => {
        if (data?.length) {
          const map = {}
          data.forEach(row => { map[row.key] = row.value })
          setContent(prev => ({ ...prev, ...map }))
        }
        setContentLoaded(true)
      })
  }, [])

  const startExam = useCallback(() => {
    setQuestions(pickQuestions(allQuestions))
    setCurrentIndex(0)
    setAnswers({})
    setResults(null)
    setPhase('quiz')
  }, [allQuestions])

  function selectAnswer(letter) {
    setAnswers(prev => ({ ...prev, [questions[currentIndex].id]: letter }))
  }

  async function submitExam() {
    setSubmitting(true)
    const scored = questions.map(q => ({
      ...q,
      options: { A: q.option_a, B: q.option_b, C: q.option_c, D: q.option_d },
      userAnswer: answers[q.id],
      isCorrect: answers[q.id] === q.correct,
    }))

    const score = scored.filter(s => s.isCorrect).length
    const total = scored.length
    const overallPercent = Math.round((score / total) * 100)

    const competencyMap = {}
    for (const s of scored) {
      if (!competencyMap[s.competency]) competencyMap[s.competency] = { correct: 0, total: 0 }
      competencyMap[s.competency].total++
      if (s.isCorrect) competencyMap[s.competency].correct++
    }

    const competencyBreakdown = Object.entries(competencyMap).map(([name, data]) => ({
      competency: name,
      correct: data.correct,
      total: data.total,
      pct: Math.round((data.correct / data.total) * 100),
    }))

    setResults({ score, total, competencyBreakdown, scored })
    setPhase('results')

    // Save to new history table
    if (user) {
      try {
        const answersData = scored.map(q => ({
          question_id: q.id,
          user_answer: answers[q.id],
          correct_answer: q.correct,
          is_correct: q.isCorrect,
        }))

        const historyRes = await authFetch('/api/exam-history', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: user.id,
            overallScore: overallPercent,
            totalQuestions: total,
            correctAnswers: score,
            answers: answersData,
          }),
        })

        const historyResult = await historyRes.json()
        if (!historyRes.ok) {
          console.error('[Exam] Failed to save to history:', historyResult.error)
        }
      } catch (err) {
        console.error('[Exam] Error saving to history:', err)
      }
    }

    // Also save to original tables for backward compatibility
    if (user) {
      const { data: session, error: sessionError } = await supabase
        .from('sessions')
        .insert({
          user_id: user.id,
          tool: 'exam',
          score_category: 'ACC Practice Exam',
          raw_input: JSON.stringify(scored.map(({ id, competency, question }) => ({ id, competency, question }))),
          raw_output: JSON.stringify({ score, total }),
          status: 'completed',
        })
        .select('id')
        .single()

      if (sessionError) {
        console.error('[Exam] sessions insert error:', sessionError.message, sessionError.details, sessionError.hint)
      } else if (session?.id) {
        const scoreRows = competencyBreakdown.map(c => {
          const { label } = proficiencyLabel(c.pct)
          return {
            session_id: session.id,
            user_id: user.id,
            score_category: 'knowledge',
            competency: c.competency,
            proficiency_level: label,
            proficiency_numeric: c.correct / c.total,
            notes: `${c.correct}/${c.total} correct`,
          }
        })
        console.log('[Exam] inserting competency_scores rows:', JSON.stringify(scoreRows))
        const { error: scoresError } = await supabase.from('competency_scores').insert(scoreRows)
        if (scoresError) console.error('[Exam] competency_scores insert error:', scoresError.message, scoresError.details, scoresError.hint)
      }
    }
    setSubmitting(false)
  }

  function advance() {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(i => i + 1)
    } else {
      submitExam()
    }
  }

  const primary = content.theme_primary_color
  const pageBg  = content.theme_page_bg
  const font    = content.theme_font_family

  // ─── START SCREEN ───
  if (phase === 'start') {
    return (
      <Layout themed active="exam" pageTitle="ACC Practice Exam">
        <div style={{ maxWidth: '900px', margin: '0 auto', padding: '48px 32px', opacity: contentLoaded ? 1 : 0, transition: 'opacity 0.3s ease-in-out' }}>
          <div style={{ marginBottom: '32px' }}>
            <p style={{ ...s.badge, background: 'var(--cr-border)', color: 'var(--cr-ink)' }}>{content.exam_start_badge}</p>
            <h1 style={{ ...s.title, color: 'var(--cr-ink)' }}>{content.exam_start_title}</h1>
            <p style={s.subtitle}>{content.exam_start_subtitle}</p>
            <ul style={s.infoList}>
              {[content.exam_start_info_1, content.exam_start_info_2, content.exam_start_info_3]
                .filter(Boolean)
                .map((item, i) => <li key={i}>{item}</li>)}
            </ul>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button onClick={startExam} disabled={loadingBank} style={{ ...s.primaryBtn, background: primary, opacity: loadingBank ? 0.5 : 1 }}>
                {loadingBank ? 'Loading questions…' : 'Start Exam'}
              </button>
              <button onClick={() => navigate('/dashboard')} style={s.backBtn}>Back to Dashboard</button>
            </div>
          </div>
        </div>
      </Layout>
    )
  }

  // ─── SUBMITTING SCREEN ───
  if (submitting) {
    return (
      <Layout themed active="exam" pageTitle="ACC Practice Exam">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 'calc(100vh - 200px)' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ marginBottom: '24px' }}>
              <LoadingBar />
            </div>
            <h2 style={{ fontSize: '20px', fontWeight: '700', color: 'var(--cr-ink)', margin: '0 0 8px' }}>Saving your results</h2>
            <p style={{ fontSize: '14px', color: 'var(--cr-muted)' }}>Please wait while we process your exam submission...</p>
          </div>
        </div>
      </Layout>
    )
  }

  // ─── RESULTS SCREEN ───
  if (phase === 'results' && results) {
    const pct = Math.round((results.score / results.total) * 100)
    const overall = proficiencyLabel(pct)

    return (
      <Layout themed active="exam" pageTitle="ACC Practice Exam">
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div style={{ ...s.card, maxWidth: '600px' }}>
            <p style={s.badge}>Exam Complete</p>
            <h1 style={s.title}>Your Results</h1>

            <div style={{ ...s.scoreCircle, borderColor: primary }}>
              <span style={{ ...s.scoreNumber, color: primary }}>{results.score}/{results.total}</span>
              <span style={{ ...s.scoreLabel, color: overall.color }}>{overall.label}</span>
            </div>

            <h2 style={s.sectionTitle}>By Competency</h2>
            <div style={s.breakdownList}>
              {results.competencyBreakdown.map(c => {
                const p = proficiencyLabel(c.pct)
                return (
                  <div key={c.competency} style={s.breakdownRow}>
                    <span style={s.competencyName}>{c.competency}</span>
                    <span style={{ ...s.profBadge, color: p.color, background: p.bg }}>
                      {c.correct}/{c.total}
                    </span>
                  </div>
                )
              })}
            </div>

            <h2 style={s.sectionTitle}>Question Review</h2>
            <div style={s.reviewList}>
              {results.scored.map((q, i) => (
                <div key={q.id} style={{ ...s.reviewItem, borderLeftColor: q.isCorrect ? 'var(--cr-success)' : 'var(--cr-text-red)' }}>
                  <p style={s.reviewQ}><strong>Q{i + 1}.</strong> {q.question}</p>
                  {q.isCorrect ? (
                    <p style={{ color: 'var(--cr-success)', fontSize: '0.8rem', margin: '0.3rem 0 0' }}>
                      ✓ Correct — {q.options[q.correct]}
                    </p>
                  ) : (
                    <>
                      <p style={{ color: 'var(--cr-text-red)', fontSize: '0.8rem', margin: '0.3rem 0 0.1rem' }}>
                        ✗ You chose ({q.userAnswer}) {q.options[q.userAnswer]}
                      </p>
                      <p style={{ color: 'var(--cr-success)', fontSize: '0.8rem', margin: '0 0 0.3rem' }}>
                        ✓ Correct: ({q.correct}) {q.options[q.correct]}
                      </p>
                      <p style={s.reviewExpl}>{q.explanation}</p>
                    </>
                  )}
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.75rem', flexWrap: 'wrap' }}>
              <button onClick={startExam} style={{ ...s.primaryBtn, background: primary }}>Take Another Exam</button>
              <button onClick={() => navigate('/dashboard')} style={s.backBtn}>Back to Dashboard</button>
            </div>
          </div>
        </div>
      </Layout>
    )
  }

  // ─── QUIZ SCREEN ───
  const q = questions[currentIndex]
  const selected = answers[q?.id]
  const isLast = currentIndex === questions.length - 1
  const progress = (currentIndex / questions.length) * 100

  return (
    <Layout themed active="exam" pageTitle="ACC Practice Exam">
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <div style={s.card}>
          <div style={s.quizHeader}>
            <span style={{ ...s.badge, color: primary }}>{q.competency}</span>
            <span style={s.counter}>Question {currentIndex + 1} of {questions.length}</span>
          </div>

          <div style={s.progressTrack}>
            <div style={{ ...s.progressFill, width: `${progress}%`, background: primary }} />
          </div>

          <p style={s.questionText}>{q.question}</p>

          <div style={s.optionsList}>
            {['A', 'B', 'C', 'D'].map(letter => (
              <button
                key={letter}
                onClick={() => selectAnswer(letter)}
                style={{ ...s.optionBtn, ...(selected === letter ? { ...s.optionSelected, borderColor: primary } : {}) }}
              >
                <span style={{ ...s.optionLetter, background: primary }}>{letter}</span>
                <span style={s.optionText}>{q[`option_${letter.toLowerCase()}`]}</span>
              </button>
            ))}
          </div>

          <div style={s.navRow}>
            {currentIndex > 0 && (
              <button onClick={() => setCurrentIndex(i => i - 1)} style={{ ...s.secondaryBtn, color: primary, borderColor: primary }}>Back</button>
            )}
            <button
              onClick={advance}
              disabled={!selected}
              style={{ ...s.primaryBtn, background: primary, marginLeft: 'auto', opacity: selected ? 1 : 0.45 }}
            >
              {isLast ? 'Submit Exam' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </Layout>
  )
}

const s = {
  page: {
    minHeight: '100vh',
    background: 'var(--cr-soft)',
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'center',
    padding: '2rem 1rem',
  },
  card: {
    background: 'var(--cr-surface)',
    borderRadius: '10px',
    boxShadow: '0 2px 16px rgba(0,0,0,0.09)',
    padding: '2rem',
    width: '100%',
    maxWidth: '680px',
  },
  badge: {
    display: 'inline-block',
    background: 'var(--cr-border)',
    color: 'var(--cr-ink)',
    fontSize: '0.75rem',
    fontWeight: '600',
    letterSpacing: '0.05em',
    textTransform: 'uppercase',
    padding: '0.25rem 0.6rem',
    borderRadius: '4px',
    marginBottom: '0.75rem',
  },
  title: {
    fontSize: '1.6rem',
    fontWeight: '700',
    color: 'var(--cr-ink)',
    margin: '0 0 0.5rem',
  },
  subtitle: {
    color: 'var(--cr-muted)',
    fontSize: '0.9rem',
    lineHeight: '1.6',
    margin: '0 0 1.25rem',
  },
  infoList: {
    color: 'var(--cr-text)',
    fontSize: '0.875rem',
    paddingLeft: '1.25rem',
    margin: '0 0 1.75rem',
    lineHeight: '1.8',
  },
  primaryBtn: {
    padding: '0.7rem 1.5rem',
    background: 'var(--cr-ink)',
    color: 'var(--cr-surface)',
    border: 'none',
    borderRadius: '6px',
    fontSize: '0.95rem',
    fontWeight: '600',
    cursor: 'pointer',
  },
  secondaryBtn: {
    padding: '0.7rem 1.25rem',
    background: 'var(--cr-surface)',
    color: 'var(--cr-ink)',
    border: '1.5px solid var(--cr-ink)',
    borderRadius: '6px',
    fontSize: '0.9rem',
    fontWeight: '600',
    cursor: 'pointer',
  },
  backBtn: {
    padding: '0.7rem 1.25rem',
    background: 'var(--cr-orange)',
    color: 'var(--cr-surface)',
    border: 'none',
    borderRadius: '6px',
    fontSize: '0.9rem',
    fontWeight: '600',
    cursor: 'pointer',
  },
  quizHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.75rem',
  },
  counter: {
    color: 'var(--cr-muted)',
    fontSize: '0.8rem',
  },
  progressTrack: {
    height: '5px',
    background: 'var(--cr-border)',
    borderRadius: '3px',
    marginBottom: '1.5rem',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    background: 'var(--cr-ink)',
    borderRadius: '3px',
    transition: 'width 0.3s ease',
  },
  questionText: {
    fontSize: '0.975rem',
    lineHeight: '1.65',
    color: 'var(--cr-text)',
    marginBottom: '1.25rem',
    fontWeight: '500',
  },
  optionsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.6rem',
    marginBottom: '1.5rem',
  },
  optionBtn: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.75rem',
    padding: '0.75rem 1rem',
    border: '1.5px solid var(--cr-border-strong)',
    borderRadius: '7px',
    background: 'var(--cr-surface)',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'border-color 0.15s, background 0.15s',
  },
  optionSelected: {
    border: '2px solid var(--cr-ink)',
    background: 'var(--cr-soft)',
  },
  optionLetter: {
    flexShrink: 0,
    width: '22px',
    height: '22px',
    borderRadius: '50%',
    background: 'var(--cr-ink)',
    color: 'var(--cr-surface)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.75rem',
    fontWeight: '700',
    lineHeight: 1,
    paddingTop: '1px',
  },
  optionText: {
    fontSize: '0.875rem',
    color: 'var(--cr-text)',
    lineHeight: '1.5',
  },
  navRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  scoreCircle: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    width: '120px',
    height: '120px',
    borderRadius: '50%',
    border: '4px solid var(--cr-ink)',
    margin: '1rem auto 1.5rem',
  },
  scoreNumber: {
    fontSize: '1.5rem',
    fontWeight: '700',
    color: 'var(--cr-ink)',
  },
  scoreLabel: {
    fontSize: '0.7rem',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  sectionTitle: {
    fontSize: '0.8rem',
    fontWeight: '700',
    color: 'var(--cr-ink)',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    margin: '1.5rem 0 0.6rem',
    borderBottom: '1px solid var(--cr-border)',
    paddingBottom: '0.4rem',
  },
  breakdownList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.4rem',
  },
  breakdownRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.4rem 0',
  },
  competencyName: {
    fontSize: '0.85rem',
    color: 'var(--cr-text)',
  },
  profBadge: {
    fontSize: '0.78rem',
    fontWeight: '600',
    padding: '0.2rem 0.5rem',
    borderRadius: '4px',
  },
  reviewList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.9rem',
  },
  reviewItem: {
    borderLeft: '3px solid',
    paddingLeft: '0.75rem',
  },
  reviewQ: {
    fontSize: '0.82rem',
    color: 'var(--cr-text)',
    margin: 0,
    lineHeight: '1.5',
  },
  reviewExpl: {
    fontSize: '0.8rem',
    color: 'var(--cr-muted)',
    margin: '0.25rem 0 0',
    lineHeight: '1.5',
    fontStyle: 'italic',
  },
}
