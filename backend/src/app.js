import express from 'express';
const app=express();


//middleares
app.use(express.json());

export default app;