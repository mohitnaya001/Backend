import dns from "node:dns";
import dotenv from 'dotenv'
import express from 'express'
import connectDB from "./db/db.js";



const app = express()

// app.get('/',(req,res)=>{
//     res.send('Hello world')
// })



dotenv.config({
    path: './.env'
})
dns.setServers(["8.8.8.8", "8.8.4.4"]);
connectDB()
.then(()=>{
    app.listen(process.env.PORT || 8000,()=>{
        console.log(`Server Is Running at Port:${process.env.PORT} `)
    })
})
.catch((err)=>{
    console.log(`MONGO DB connection Failed!!`,err)
})


// app.listen(process.env.PORT,()=>{
//     console.log(`app listen port =${PORT}`)
// })



// ( async ()=>{
//     try{
//         await mongoose.connect(`${process.env.MONGODB_URI}/${DB_NAME}`)
//         app.on('error',(error)=>{
//             console.log('ERR',error)
//             throw error
//         })

//         app.listen(process.env.PORT,()=>{
//             console.log(`App listen port : ${process.env.PORT}`)
//         })
//     }catch (error){
//         console.log('Error',error)
//         throw error
//     }
// })()