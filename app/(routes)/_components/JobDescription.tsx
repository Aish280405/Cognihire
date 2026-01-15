import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import React from 'react'

function JobDescription({onHandleInputChange}:any) {
  return (
    <div>
      <div>
        <label>Job Title</label>
        <Input placeholder='e.g. Software Engineer' className='mt-2'onChange={(event) => onHandleInputChange('jobTitle', event.target.value)}/>
      </div>
      <div>
        <label>Job Description</label>
        <Textarea placeholder='Enter or paste job description' className='mt-2 h-[200px]'onChange={(event) => onHandleInputChange('jobDescription', event.target.value)}/>
      </div>
    </div>
  )
}

export default JobDescription