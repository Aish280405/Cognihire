"use client"

import Image from "next/image"
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { SignedIn, SignedOut, UserButton } from '@clerk/nextjs'

function Header() {
  return (
    <nav className="flex w-full items-center justify-between border-t border-b border-neutral-200 px-4 py-4 dark:border-neutral-800">
        <div className="flex items-center gap-2">
                <Image src={"/logo.svg"} alt="Logo" width={40} height={40} />
                <h1 className="text-base font-bold md:text-2xl">Cognihire</h1>
        </div>
        <div className="flex items-center gap-4">
          <SignedOut>
            <Link href="/sign-in">
              <Button size={'lg'}>
                  Login
              </Button>
            </Link>
          </SignedOut>
          <SignedIn>
            <Link href="/dashboard">
            </Link>
            <UserButton />
          </SignedIn>
        </div>
    </nav>
  )
}

export default Header