"use client"
import { Button } from '@/components/ui/button';
import { useUser } from '@clerk/nextjs'
import React,{useState} from 'react'
import Empty from './Empty';
import CreateDialog from '../_components/CreateDialog';

function Dashboard() {
  const {user}=useUser();
  const[interviewList,setInterviewList]=React.useState([]);
  return (
    <div className='py-20 px-10 md:px-28 lg:px-44 xl:pd-56'>
      <div className='flex justify-between items-center'>
        <div>
          <h2 className='text-lg text-gray-400'>
            My Dashboard
          </h2>
          <h2 className='text-3xl font-bold'>Welcome,{user?.fullName}</h2>
        </div>
        <CreateDialog />
      </div>
      {interviewList.length==0&&
        <Empty />
      }
    </div>
  )
}

export default Dashboard