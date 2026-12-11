const dotenv = require('dotenv');
dotenv.config();

const { sendVerificationOTP } = require('./src/services/email.service');

async function test() {
  try {
    console.log("Testing email using BREVO_API_KEY...");
    const res = await sendVerificationOTP('namitagiri783@gmail.com', '123456');
    console.log("Success:", res);
  } catch (err) {
    console.error("Failed:", err.message);
    if (err.response) {
      console.error(err.response.data);
    }
  }
}

test();
