import { Button } from '@/components/ui/button'
import Image from 'next/image'
import React from 'react'
import CreateDialog from '../_components/CreateDialog'

function Empty() {
  return (
    <div className='mt-10 flex flex-col items-center gap-5 border border-dashed border-gray-300 bg-gray-50 rounded-md py-20'>
        <Image src={'/nointerview.jpg'} alt='emptyState' width={300} height={200}/>
        <h2 className='mt-2 text-lg text-gray-500'>You do not have any interview created</h2>
        <CreateDialog />
    </div>
  )
}

export default Empty