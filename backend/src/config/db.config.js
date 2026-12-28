import mongoose from 'mongoose';

export async function connectDB(){
try{
    const uri=process.env.MONGODB_URI
    if(!uri){
        throw new Error("Mongodb uri is missing!");
    }
     await mongoose.connect(uri);
     console.log("Mongodb connected Sucessfully!");
}catch(e){
    console.log(e.message);
}
}