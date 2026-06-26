"use client"
import React, { useState } from 'react'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import ResumeUpload from './ResumeUpload'
import JobDescription from './JobDescription'
import axios from 'axios'
import { useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { useUser } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'

function CreateDialog() {
    const [formData, setFormData] = useState<any>();
    const [files, setFiles] = useState<File | null>();
    const [loading, setLoading] = useState(false);
    const [open, setOpen] = useState(false);
    const createInterview = useMutation(api.interviews.createInterview);
    const { user } = useUser();
    const router = useRouter();

    const onHandleInputChange = (field: string, value: string) => {
        setFormData((prevData: any) => ({
            ...prevData,
            [field]: value
        }))
    }

    const onSubmit = async () => {
        if (!files || !user?.primaryEmailAddress?.emailAddress) return;
        setLoading(true);
        const data = new FormData();
        data.append("file", files);
        if (formData?.jobTitle) data.append("jobTitle", formData.jobTitle);
        if (formData?.jobDescription) data.append("jobDescription", formData.jobDescription);
        try {
            const res = await axios.post('/api/generate_interview_ques', data)
            const questions = res.data.questions;

            // Save to Convex
            const interviewId = await createInterview({
                userEmail: user.primaryEmailAddress.emailAddress,
                jobTitle: formData?.jobTitle,
                jobDescription: formData?.jobDescription,
                questions: questions,
            });

            setOpen(false);
            router.push(`/interview/${interviewId}`);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button>+Create Interview</Button></DialogTrigger>
            <DialogContent className='min-w-3xl'>
                <DialogHeader>
                    <DialogTitle>Please submit the following details</DialogTitle>
                    <DialogDescription>
                        <Tabs defaultValue="upload" className="w-full mt-5">
                            <TabsList>
                                <TabsTrigger value="upload">Resume Upload</TabsTrigger>
                                <TabsTrigger value="job-des">Job Description</TabsTrigger>
                            </TabsList>
                            <TabsContent value="upload"><ResumeUpload setFiles={(files: File) => setFiles(files)} /></TabsContent>
                            <TabsContent value="job-des"><JobDescription onHandleInputChange={onHandleInputChange} /></TabsContent>
                        </Tabs>
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant={'ghost'}>Cancel</Button>
                    </DialogClose>
                    <Button onClick={onSubmit} disabled={loading || !files}>
                        {loading ? 'Generating...' : 'Submit'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default CreateDialog
