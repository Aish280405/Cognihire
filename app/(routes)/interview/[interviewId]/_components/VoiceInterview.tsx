"use client"
import React, { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import {
    BarVisualizer,
    LiveKitRoom,
    RoomAudioRenderer,
    StartAudio,
    TrackToggle,
    useRoomContext,
    useVoiceAssistant,
} from '@livekit/components-react'
import { Track } from 'livekit-client'
import '@livekit/components-styles'
import { Button } from '@/components/ui/button'

type TranscriptEntry = { role: string; text: string; ts: number }

type Props = {
    interviewId: string
    jobTitle?: string
    status: string
    transcript?: TranscriptEntry[]
    onCancel: () => void
}

type ConnectionDetails = { serverUrl: string; participantToken: string }

// If the interviewer agent hasn't joined by then, something is wrong (worker down, bad config).
const AGENT_JOIN_TIMEOUT_MS = 20_000

function VoiceInterview({ interviewId, jobTitle, status, transcript, onCancel }: Props) {
    const [details, setDetails] = useState<ConnectionDetails | null>(null)
    const [starting, setStarting] = useState(false)
    const [ended, setEnded] = useState(false)
    const [error, setError] = useState<string | null>(null)
    // Set when we tear the room down because of an error, so the resulting
    // disconnect isn't treated as the candidate finishing the interview.
    const failedRef = useRef(false)

    // The agent sets status back to "pending" if the candidate never spoke.
    useEffect(() => {
        if (ended && status === 'pending') {
            setEnded(false)
            setError("We didn't hear any answers in that session. Check your microphone and try again.")
        }
    }, [ended, status])

    const fail = (message: string) => {
        failedRef.current = true
        setDetails(null)
        setError(message)
    }

    const start = async () => {
        setStarting(true)
        setError(null)
        failedRef.current = false
        try {
            const res = await axios.post('/api/livekit-token', { interviewId })
            setDetails(res.data)
        } catch (e: any) {
            setError(e?.response?.data?.error || 'Could not start the voice interview.')
        } finally {
            setStarting(false)
        }
    }

    const handleEnd = () => {
        if (failedRef.current) return
        setDetails(null)
        setEnded(true)
    }

    if (ended) {
        return (
            <div className='border rounded-lg p-10 text-center'>
                <h3 className='text-lg font-semibold'>Wrapping up your interview...</h3>
                <p className='text-gray-500 mt-2'>Your feedback report will appear here in a moment.</p>
            </div>
        )
    }

    if (!details) {
        return (
            <div className='border rounded-lg p-8'>
                <h3 className='text-xl font-semibold'>Voice interview</h3>
                <ul className='text-gray-600 mt-3 space-y-1 text-sm list-disc pl-5'>
                    <li>An AI interviewer will ask you questions out loud and follow up on your answers.</li>
                    <li>Use headphones in a quiet room for the best results.</li>
                    <li>The session lasts up to 20 minutes. You can end it anytime.</li>
                </ul>
                {error && <p className='text-sm text-red-600 mt-4'>{error}</p>}
                <div className='flex gap-3 mt-6'>
                    <Button variant='outline' onClick={onCancel} disabled={starting}>Back</Button>
                    <Button onClick={start} disabled={starting}>
                        {starting ? 'Connecting...' : 'Start voice interview'}
                    </Button>
                </div>
            </div>
        )
    }

    return (
        <LiveKitRoom
            serverUrl={details.serverUrl}
            token={details.participantToken}
            connect
            audio
            video={false}
            onDisconnected={handleEnd}
            onMediaDeviceFailure={() =>
                fail('We could not access your microphone. Allow microphone access in your browser and try again.')
            }
            onError={(e) => {
                console.error(e)
                fail('The connection failed. Please try again.')
            }}
        >
            <ActiveSession
                jobTitle={jobTitle}
                transcript={transcript}
                onAgentTimeout={() => fail('The interviewer could not join. Please try again in a moment.')}
            />
            <RoomAudioRenderer />
            <StartAudio label='Click to enable audio' className='mt-4' />
        </LiveKitRoom>
    )
}

function ActiveSession({ jobTitle, transcript, onAgentTimeout }: {
    jobTitle?: string
    transcript?: TranscriptEntry[]
    onAgentTimeout: () => void
}) {
    const room = useRoomContext()
    const { state, audioTrack, agent } = useVoiceAssistant()
    const [elapsed, setElapsed] = useState(0)
    const transcriptEnd = useRef<HTMLDivElement>(null)
    const onAgentTimeoutRef = useRef(onAgentTimeout)
    onAgentTimeoutRef.current = onAgentTimeout

    useEffect(() => {
        const startedAt = Date.now()
        const id = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000)
        return () => clearInterval(id)
    }, [])

    useEffect(() => {
        if (agent) return
        const id = setTimeout(() => onAgentTimeoutRef.current(), AGENT_JOIN_TIMEOUT_MS)
        return () => clearTimeout(id)
    }, [agent])

    useEffect(() => {
        transcriptEnd.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }, [transcript?.length])

    const statusLabel: Record<string, string> = {
        connecting: 'Connecting...',
        initializing: 'Interviewer is joining...',
        listening: 'Listening',
        thinking: 'Thinking...',
        speaking: 'Interviewer speaking',
    }
    const mm = String(Math.floor(elapsed / 60)).padStart(2, '0')
    const ss = String(elapsed % 60).padStart(2, '0')

    return (
        <div className='space-y-6'>
            <div className='border rounded-lg p-6'>
                <div className='flex justify-between items-center'>
                    <div>
                        <h3 className='font-semibold'>{jobTitle || 'Interview'}</h3>
                        <p className='text-sm text-gray-500'>
                            {agent ? statusLabel[state] ?? state : 'Waiting for interviewer...'}
                        </p>
                    </div>
                    <span className='text-sm font-mono text-gray-500'>{mm}:{ss}</span>
                </div>
                <div className='h-32 my-6 flex justify-center'>
                    <BarVisualizer state={state} track={audioTrack} barCount={7} />
                </div>
                <div className='flex justify-center gap-3'>
                    <TrackToggle source={Track.Source.Microphone} className='px-4 py-2 rounded-md border text-sm'>
                        Microphone
                    </TrackToggle>
                    <Button variant='destructive' onClick={() => room.disconnect()}>
                        End interview
                    </Button>
                </div>
            </div>

            <div className='border rounded-lg p-6'>
                <h4 className='font-semibold mb-3'>Transcript</h4>
                <div className='max-h-80 overflow-y-auto space-y-3 text-sm'>
                    {(transcript ?? []).length === 0 && (
                        <p className='text-gray-400'>The conversation will appear here.</p>
                    )}
                    {(transcript ?? []).map((t, i) => (
                        <div key={i}>
                            <span className={`font-medium ${t.role === 'candidate' ? 'text-blue-700' : 'text-gray-800'}`}>
                                {t.role === 'candidate' ? 'You' : 'Interviewer'}:
                            </span>{' '}
                            <span className='text-gray-700'>{t.text}</span>
                        </div>
                    ))}
                    <div ref={transcriptEnd} />
                </div>
            </div>
        </div>
    )
}

export default VoiceInterview
