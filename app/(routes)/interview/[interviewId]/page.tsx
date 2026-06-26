"use client"
import React, { useState } from 'react'
import { useQuery, useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { useParams, useRouter } from 'next/navigation'
import { Id } from '@/convex/_generated/dataModel'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import axios from 'axios'

function InterviewPage() {
    const params = useParams();
    const router = useRouter();
    const interviewId = params.interviewId as string;
    const interview = useQuery(api.interviews.getInterview, {
        interviewId: interviewId as Id<"interviews">
    });
    const submitAnswers = useMutation(api.interviews.submitAnswers);
    const saveFeedback = useMutation(api.interviews.saveFeedback);

    const [currentQuestion, setCurrentQuestion] = useState(0);
    const [answers, setAnswers] = useState<string[]>([]);
    const [submitting, setSubmitting] = useState(false);
    const [showFeedback, setShowFeedback] = useState(false);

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
