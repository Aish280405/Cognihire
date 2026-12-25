"use client"
import { Button } from '@/components/ui/button';
import { useUser } from '@clerk/nextjs'
import React from 'react'
import Empty from './Empty';
import CreateDialog from '../_components/CreateDialog';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import Link from 'next/link';

function Dashboard() {
  const { user } = useUser();
  const interviewList = useQuery(
    api.interviews.getUserInterviews,
    user?.primaryEmailAddress?.emailAddress
      ? { userEmail: user.primaryEmailAddress.emailAddress }
      : "skip"
  );

  return (
    <div className='py-20 px-10 md:px-28 lg:px-44 xl:px-56'>
      <div className='flex justify-between items-center'>
        <div>
          <h2 className='text-lg text-gray-400'>My Dashboard</h2>
          <h2 className='text-3xl font-bold'>Welcome, {user?.fullName}</h2>
        </div>
        <CreateDialog />
      </div>

      {interviewList === undefined ? (
        <div className='mt-10 text-center text-gray-400'>Loading...</div>
      ) : interviewList.length === 0 ? (
        <Empty />
      ) : (
        <div className='mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5'>
          {interviewList.map((interview) => (
            <Link key={interview._id} href={`/interview/${interview._id}`}>
              <div className='border border-gray-200 rounded-lg p-5 hover:shadow-md transition-all cursor-pointer'>
                <h3 className='text-lg font-semibold'>
                  {interview.jobTitle || 'Untitled Interview'}
                </h3>
                <p className='text-sm text-gray-500 mt-1'>
                  {interview.questions.length} questions{interview.mode === 'voice' ? ' · Voice' : ''}
                </p>
                <div className='flex justify-between items-center mt-3'>
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    interview.status === 'completed'
                      ? 'bg-green-100 text-green-700'
                      : interview.status === 'in-progress'
                      ? 'bg-yellow-100 text-yellow-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}>
                    {interview.status}
                  </span>
                  <span className='text-xs text-gray-400'>
                    {new Date(interview.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

export default Dashboard
