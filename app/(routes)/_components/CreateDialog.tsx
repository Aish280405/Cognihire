import React from 'react'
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
function CreateDialog() {
  return (
    <Dialog>
        <DialogTrigger><Button>+Create Interview</Button></DialogTrigger>
        <DialogContent className='min-w-3xl'>
                <DialogHeader>
                    <DialogTitle>Please submit the following details</DialogTitle>
                    <DialogDescription>
                        <Tabs defaultValue="upload" className="w-full mt-5">
                            <TabsList>
                                <TabsTrigger value="upload">Resume Upload</TabsTrigger>
                                <TabsTrigger value="job-des">Job Description</TabsTrigger>
                            </TabsList>
                            <TabsContent value="upload"><ResumeUpload/></TabsContent>
                            <TabsContent value="job-des"><JobDescription/></TabsContent>
                        </Tabs>
                    </DialogDescription>
                </DialogHeader>
        </DialogContent>
    </Dialog>
  )
}

export default CreateDialog