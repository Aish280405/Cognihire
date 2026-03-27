import { NextRequest, NextResponse } from "next/server";
import ImageKit from "imagekit";
import axios from "axios";
var imagekit = new ImageKit({
    publicKey : process.env.IMAGEKIT_PUBLIC_KEY!,
    privateKey : process.env.IMAGEKIT_PRIVATE_KEY!,
    urlEndpoint : process.env.IMAGEKIT_URL_ENDPOINT!
});
export async function POST(request: NextRequest) {
    const formData = await request.formData();
    const file = formData.get("file") as File;
    const bytes=await file.arrayBuffer();
    const buffer=Buffer.from(bytes);
    try {
        const uploadPdf = await imagekit.upload({
            file : buffer, 
            fileName : Date.now().toString() + ".pdf",
            useUniqueFileName : true
        });
        //call n8n webhook
        const result=await axios.post('http://localhost:5678/webhook/generate-questions',{resumeUrl:uploadPdf?.url})
        console.log(result.data);   

        return NextResponse.json(result.data,{status:200});
    }catch(e){
        console.log(e);
    }

}
