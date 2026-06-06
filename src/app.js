const express=require("express")
const app=express()
const cors = require("cors");


const notemodel=require('./models/notes.models')
app.use(express.json())
app.use(cors());

app.post('/notes',async(req,res)=>{
    const data=req.body
    await notemodel.create({
        title:data.title,
        description:data.description
    })
    res.status(201).json({
        message:"note created successfully"
    })

})

app.get('/notes',async(req,res)=>{
    const notes=await notemodel.find()

    res.status(200).json({
        notes:notes,
        message:"data fetched successfully"
    })
})
app.delete('/notes/:id',async(req,res)=>{
    const id=req.params.id
    await notemodel.findOneAndDelete({
        _id:id
    })

    res.status(200).json({
        message:"Notes deleted successfully"
    })
})


app.patch('/notes/:id',async(req,res)=>{
    const id=req.params.id
    const description=req.body.description
    const title=req.body.title
    await notemodel.findOneAndUpdate({_id:id},
    {
        title:title,
        description:description
    })
    res.status(201).json({
        message:"notes updated successfully"
    })

})


module.exports=app