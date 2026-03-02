const express = require('express');
const dotenv = require('dotenv');
const connectDB =require('./config/db');
const cookieParser =require('cookie-parser');
const mongoSanitize = require('@exortek/express-mongo-sanitize')
const {xss}=require('express-xss-sanitizer');
const helmet=require('helmet');
const rateLimit=require('express-rate-limit')
const hpp=require('hpp');
const cors=require('cors');
const swaggerJsDoc = require('swagger-jsdoc');
const swaggerUI = require('swagger-ui-express');








//Load env vars
dotenv.config({path: './config/config.env'});

connectDB();
const app=express();
// add cookie paser
app.use(cookieParser());
app.use(express.json());

//Prevent http param pollutions
app.use(hpp());


//Rate Limiting
const limiter=rateLimit({
windowMs:10*60*1000,//10 mins
max: 100});
app.use(limiter);
//sanitize

app.use(mongoSanitize());

//Enable CORS
app.use(cors());

//Set security headers
app.use(helmet())
//Prevent XSS attacks
app.use(xss());


const swaggerOptions = {
  swaggerDefinition: {
    openapi: '3.0.0',
    info: {
      title: 'Library API',
      version: '1.0.0',
      description: 'A simple Express VacQ API'
    },
    servers: [
  {
    url: 'http://localhost:5000/api/v1'
  }
],
  },
  apis: ['./routes/*.js'],
};

const swaggerDocs = swaggerJsDoc(swaggerOptions);
app.use('/api-docs', swaggerUI.serve, swaggerUI.setup(swaggerDocs));




app.set('query parser', 'extended');
const hospitals =require ('./routes/hospitals');
const appointments =require('./routes/appointments');
const auth = require('./routes/auth');
app.use('/api/v1/hospitals',hospitals);
app.use('/api/v1/appointments', appointments);
app.use('/api/v1/auth',auth);


const PORT=process.env.PORT || 5000;
const server = app.listen(PORT,console.log('Server running in ',process.env.NODE_ENV, 'mode on port ', PORT));

process.on('unhandledRejection', (err,promise)=>{
console.log( `Error: ${err.message}` ); 
 server.close(()=>process.exit(1));
});
