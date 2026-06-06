const mongoose=require('mongoose')

async function connectdb(){
    await mongoose.connect("mongodb://localhost:27017/practice1")
    console.log("Connected to DB")
}

module.exports=connectdb