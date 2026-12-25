"use client"
import { UserDetailContext } from '@/context/UserDetailContext'
import { api } from '@/convex/_generated/api'
import { useUser } from '@clerk/nextjs'
import { useConvexAuth, useMutation } from 'convex/react'
import React, { createContext, useEffect, useState } from 'react'

function Provider({children}:any) {
  const { user } = useUser();
  const { isAuthenticated } = useConvexAuth();
  const createUserMutation = useMutation(api.users.CreateNewUser);
  const[userDetail,setUserDetail]=useState<any>();
  useEffect(() => {
    // Wait until Convex has validated the Clerk token.
    user && isAuthenticated && createNewUser();
  }, [user, isAuthenticated]);

  const createNewUser = async () => {
    if (!user) return;
    const result = await createUserMutation({
      email: user?.primaryEmailAddress?.emailAddress ?? '',
      imageUrl: user?.imageUrl,
      name: user?.fullName ?? ''
    });
    console.log(result);
    setUserDetail(result);
  };
  return (
    <UserDetailContext.Provider value={{userDetail,setUserDetail}}>
    <div>{children}</div>
    </UserDetailContext.Provider>
  )
}

export default Provider