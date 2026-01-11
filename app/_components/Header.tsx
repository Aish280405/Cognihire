"use client"

import React from 'react'
import Image from "next/image"
import { Button } from '@/components/ui/button'
import Link from 'next/link'

function Header() {
  return (
    <nav className="flex w-full items-center justify-between border-t border-b border-neutral-200 px-4 py-4 dark:border-neutral-800">
        <div className="flex items-center gap-2">
                <Image src={"/logo.svg"} alt="Logo" width={40} height={40} />
                <h1 className="text-base font-bold md:text-2xl">Cognihire</h1>
        </div>
        <Link href="/dashboard">
          <Button size={'lg'}>
              Login
          </Button>
        </Link>
    </nav>
  )
}

export default Header