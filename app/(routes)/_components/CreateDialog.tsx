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
function CreateDialog() {
    const [formData,setFormData]=useState<any>();
    const [files,setFiles]=useState<File|null>();
    const[loading,setLoading]=useState(false);
    const onHandleInputChange=(field:string,value:string)=>{
        setFormData((prevData:any)=>({
            ...prevData,
            [field]:value
        }))
    }
    const onSubmit=async()=>{
        if(!files) return;
        setLoading(true);
        const formData=new FormData();
        formData.append("file",files);
        try{
            const res= await axios.post('/api/generate_interview_ques',formData)
            console.log(res.data);
        }catch(e){
            console.log(e);
        }
        finally{
            setLoading(false);
        }
    }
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
                            <TabsContent value="upload"><ResumeUpload setFiles={(files:File) => setFiles(files)}/></TabsContent>
                            <TabsContent value="job-des"><JobDescription onHandleInputChange={onHandleInputChange}/></TabsContent>
                        </Tabs>
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <DialogClose>
                        <Button variant={'ghost'}>Cancel</Button>
                    </DialogClose>
                    <Button onClick={onSubmit} disabled={loading|| !files}>Submit</Button>
                </DialogFooter>
        </DialogContent>

    </Dialog>
  )
}

export default CreateDialog