"use client"
import React, { useEffect, useRef, useState } from 'react'
import { useConvexAuth, useQuery, useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { useParams, useRouter } from 'next/navigation'
import { Id } from '@/convex/_generated/dataModel'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import axios from 'axios'
import { Keyboard, Mic } from 'lucide-react'
import VoiceInterview from './_components/VoiceInterview'

function InterviewPage() {
    const params = useParams();
    const router = useRouter();
    const interviewId = params.interviewId as string;
    const { isAuthenticated } = useConvexAuth();
    const interview = useQuery(
        api.interviews.getInterview,
        isAuthenticated ? { interviewId: interviewId as Id<"interviews"> } : "skip"
    );
    const submitAnswers = useMutation(api.interviews.submitAnswers);
    const saveFeedback = useMutation(api.interviews.saveFeedback);

    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [answers, setAnswers] = useState<string[]>([]);
    const [submitting, setSubmitting] = useState(false);
    const [showFeedback, setShowFeedback] = useState(false);
    const [mode, setMode] = useState<'text' | 'voice' | null>(null);
    const [feedbackError, setFeedbackError] = useState(false);
    const feedbackRequested = useRef(false);

    // After a voice interview ends, generate feedback from the transcript once.
    useEffect(() => {
        if (!interview || interview.mode !== 'voice' || interview.status !== 'completed') return;
        if (interview.feedback || feedbackRequested.current) return;
        feedbackRequested.current = true;
        axios.post('/api/generate_feedback', {
            questions: interview.questions,
            transcript: interview.transcript ?? [],
            jobTitle: interview.jobTitle,
        })
            .then((res) => {
                const total = interview.questions.length;
                const feedback = (Array.isArray(res.data.feedback) ? res.data.feedback : [])
                    .map((f: any) => ({
                        questionIndex: Number(f.questionIndex),
                        rating: Number(f.rating),
                        feedback: String(f.feedback ?? ''),
                    }))
                    .filter((f: any) => Number.isInteger(f.questionIndex) && f.questionIndex >= 0
                        && f.questionIndex < total && Number.isFinite(f.rating));
                return saveFeedback({ interviewId: interviewId as Id<"interviews">, feedback });
            })
            .catch((e) => {
                console.error(e);
                setFeedbackError(true);
            });
    }, [interview, interviewId, saveFeedback]);

    if (interview === undefined) {
        return <div className='flex justify-center items-center h-screen'>Loading...</div>;
    }

    if (!interview) {
        return <div className='flex justify-center items-center h-screen'>Interview not found</div>;
    }

    const questions = interview.questions;
    const totalQuestions = questions.length;

    const handleAnswerChange = (value: string) => {
        const newAnswers = [...answers];
        newAnswers[currentQuestion] = value;
        setAnswers(newAnswers);
    };

    const handleNext = () => {
        if (currentQuestion < totalQuestions - 1) {
            setCurrentQuestion(currentQuestion + 1);
        }
    };

    const handlePrev = () => {
        if (currentQuestion > 0) {
            setCurrentQuestion(currentQuestion - 1);
        }
    };

    const handleSubmit = async () => {
        setSubmitting(true);
        try {
            const formattedAnswers = answers.map((answer, index) => ({
                questionIndex: index,
                answer: answer || '',
            }));

            await submitAnswers({
                interviewId: interviewId as Id<"interviews">,
                answers: formattedAnswers,
            });

            // Generate feedback using Gemini
            const feedbackRes = await axios.post('/api/generate_feedback', {
                questions: questions,
                answers: formattedAnswers,
                jobTitle: interview.jobTitle,
            });

            if (feedbackRes.data.feedback) {
                await saveFeedback({
                    interviewId: interviewId as Id<"interviews">,
                    feedback: feedbackRes.data.feedback,
                });
            }

            setShowFeedback(true);
        } catch (e) {
            console.error(e);
        } finally {
            setSubmitting(false);
        }
    };

    // Voice interview results
    if (interview.mode === 'voice' && interview.status === 'completed') {
        const feedback = [...(interview.feedback ?? [])].sort((a, b) => a.questionIndex - b.questionIndex);
        const avg = feedback.length
            ? (feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length).toFixed(1)
            : null;
        const minutes = interview.durationSec ? Math.max(1, Math.round(interview.durationSec / 60)) : null;
        return (
            <div className='py-10 px-10 md:px-28 lg:px-44 xl:px-56'>
                <h2 className='text-3xl font-bold mb-2'>Interview Complete</h2>
                <p className='text-gray-500 mb-8'>
                    {interview.jobTitle || 'Interview'} — voice interview{minutes ? `, ${minutes} min` : ''}
                    {avg ? ` — average rating ${avg}/10` : ''}
                </p>

                {!interview.feedback ? (
                    <div className='border rounded-lg p-6 text-gray-500'>
                        {feedbackError
                            ? 'We could not generate feedback for this interview. Refresh the page to try again.'
                            : 'Generating your feedback...'}
                    </div>
                ) : (
                    <div className='space-y-6'>
                        {feedback.map((f) => (
                            <div key={f.questionIndex} className='border rounded-lg p-5'>
                                <h3 className='font-semibold mb-2'>
                                    {questions[f.questionIndex]?.question ?? `Question ${f.questionIndex + 1}`}
                                </h3>
                                <div className='mt-3 bg-green-50 p-3 rounded'>
                                    <div className='flex items-center gap-2 mb-1'>
                                        <strong className='text-sm'>Rating:</strong>
                                        <span className='text-sm font-bold text-green-700'>{f.rating}/10</span>
                                    </div>
                                    <p className='text-sm text-gray-700'>{f.feedback}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <details className='mt-8 border rounded-lg p-5'>
                    <summary className='font-semibold cursor-pointer'>Full transcript</summary>
                    <div className='mt-4 space-y-3 text-sm'>
                        {(interview.transcript ?? []).map((t, i) => (
                            <div key={i}>
                                <span className={`font-medium ${t.role === 'candidate' ? 'text-blue-700' : 'text-gray-800'}`}>
                                    {t.role === 'candidate' ? 'You' : 'Interviewer'}:
                                </span>{' '}
                                <span className='text-gray-700'>{t.text}</span>
                            </div>
                        ))}
                    </div>
                </details>

                <Button className='mt-8' onClick={() => router.push('/dashboard')}>
                    Back to Dashboard
                </Button>
            </div>
        );
    }

    // Show feedback view if completed
    if (interview.status === 'completed' || showFeedback) {
        return (
            <div className='py-10 px-10 md:px-28 lg:px-44 xl:px-56'>
                <h2 className='text-3xl font-bold mb-2'>Interview Complete</h2>
                <p className='text-gray-500 mb-8'>
                    {interview.jobTitle || 'Interview'} — {totalQuestions} questions
                </p>
                <div className='space-y-6'>
                    {questions.map((q, index) => (
                        <div key={index} className='border rounded-lg p-5'>
                            <div className='flex items-center gap-2 mb-2'>
                                <span className='text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700'>
                                    {q.type}
                                </span>
                                <span className='text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600'>
                                    {q.difficulty}
                                </span>
                            </div>
                            <h3 className='font-semibold mb-2'>Q{index + 1}: {q.question}</h3>
                            <p className='text-sm text-gray-600 bg-gray-50 p-3 rounded'>
                                <strong>Your answer:</strong> {interview.answers?.[index]?.answer || 'No answer'}
                            </p>
                            {interview.feedback?.[index] && (
                                <div className='mt-3 bg-green-50 p-3 rounded'>
                                    <div className='flex items-center gap-2 mb-1'>
                                        <strong className='text-sm'>Rating:</strong>
                                        <span className='text-sm font-bold text-green-700'>
                                            {interview.feedback[index].rating}/10
                                        </span>
                                    </div>
                                    <p className='text-sm text-gray-700'>
                                        {interview.feedback[index].feedback}
                                    </p>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
                <Button className='mt-8' onClick={() => router.push('/dashboard')}>
                    Back to Dashboard
                </Button>
            </div>
        );
    }

    if (mode === null) {
        return (
            <div className='py-10 px-10 md:px-28 lg:px-44 xl:px-56'>
                <h2 className='text-2xl font-bold'>{interview.jobTitle || 'Interview'}</h2>
                <p className='text-gray-500 mb-8'>{totalQuestions} questions prepared from your resume. How do you want to answer?</p>
                <div className='grid grid-cols-1 md:grid-cols-2 gap-5'>
                    <button
                        onClick={() => setMode('voice')}
                        className='text-left border rounded-lg p-6 hover:shadow-md transition-all'
                    >
                        <Mic className='h-6 w-6 mb-3' />
                        <h3 className='font-semibold'>Voice interview</h3>
                        <p className='text-sm text-gray-500 mt-1'>
                            Talk with an AI interviewer that asks follow-up questions, like a real interview.
                        </p>
                    </button>
                    <button
                        onClick={() => setMode('text')}
                        className='text-left border rounded-lg p-6 hover:shadow-md transition-all'
                    >
                        <Keyboard className='h-6 w-6 mb-3' />
                        <h3 className='font-semibold'>Text interview</h3>
                        <p className='text-sm text-gray-500 mt-1'>
                            Type your answers to each question at your own pace.
                        </p>
                    </button>
                </div>
            </div>
        );
    }

    if (mode === 'voice') {
        return (
            <div className='py-10 px-10 md:px-28 lg:px-44 xl:px-56'>
                <h2 className='text-2xl font-bold mb-6'>{interview.jobTitle || 'Interview'}</h2>
                <VoiceInterview
                    interviewId={interviewId}
                    jobTitle={interview.jobTitle}
                    status={interview.status}
                    transcript={interview.transcript}
                    onCancel={() => setMode(null)}
                />
            </div>
        );
    }

    return (
        <div className='py-10 px-10 md:px-28 lg:px-44 xl:px-56'>
            <div className='flex justify-between items-center mb-8'>
                <div>
                    <h2 className='text-2xl font-bold'>{interview.jobTitle || 'Interview'}</h2>
                    <p className='text-gray-500'>Question {currentQuestion + 1} of {totalQuestions}</p>
                </div>
                <div className='text-sm text-gray-400'>
                    {answers.filter(a => a && a.trim()).length}/{totalQuestions} answered
                </div>
            </div>

            {/* Progress bar */}
            <div className='w-full bg-gray-200 rounded-full h-2 mb-8'>
                <div
                    className='bg-blue-600 h-2 rounded-full transition-all'
                    style={{ width: `${((currentQuestion + 1) / totalQuestions) * 100}%` }}
                />
            </div>

            {/* Question */}
            <div className='border rounded-lg p-6 mb-6'>
                <div className='flex items-center gap-2 mb-3'>
                    <span className='text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700'>
                        {questions[currentQuestion].type}
                    </span>
                    <span className='text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600'>
                        {questions[currentQuestion].difficulty}
                    </span>
                </div>
                <h3 className='text-lg font-semibold'>
                    {questions[currentQuestion].question}
                </h3>
            </div>

            {/* Answer input */}
            <Textarea
                placeholder='Type your answer here...'
                className='min-h-[200px] mb-6'
                value={answers[currentQuestion] || ''}
                onChange={(e) => handleAnswerChange(e.target.value)}
            />

            {/* Navigation */}
            <div className='flex justify-between'>
                <Button variant='outline' onClick={handlePrev} disabled={currentQuestion === 0}>
                    Previous
                </Button>
                <div className='flex gap-3'>
                    {currentQuestion === totalQuestions - 1 ? (
                        <Button onClick={handleSubmit} disabled={submitting}>
                            {submitting ? 'Submitting...' : 'Submit Interview'}
                        </Button>
                    ) : (
                        <Button onClick={handleNext}>
                            Next
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
}

export default InterviewPage
