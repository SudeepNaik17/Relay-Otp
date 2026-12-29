import 'dotenv/config';
import http from 'http';
import app from './src/app.js';
import { connectDB } from './src/config/db.config.js';
import { getRedis } from './src/config/redis.config.js';

//creating http server
const server=http.createServer(app)

const PORT=process.env.PORT || 3001;

const startServer= async()=>{
    try{
        await connectDB();
        const redis=getRedis();

        await redis.ping();

        //server start
        server.listen(PORT,()=>{
        console.log(`Server started at http://localhost:${PORT}`);
})
    }catch(e){
        console.log("Server not started!!")
        process.exit(1);
    }
}

startServer();