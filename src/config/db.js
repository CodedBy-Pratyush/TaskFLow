const mongoose = require("mongoose");

const connectDb = async ()=> {
    try{
await mongoose.connect(process.env.Mongo_URI);

console.log("mongo done bro")

    }
catch(err){
console.error("mongo db not connected" , err.message);
process.exit(1);
}
};


module.exports = connectDb ;