import { text } from "express";
import Mailgen from "mailgen";
import nodemailer from "nodemailer";

const sendEmail = async (option) => {
    const mailGenerator= new Mailgen({
        theme:"default",
        product:{
            name:"Project Management App",
            link:"http://taskmanager.com"
        }
    });
    const emailTextual=mailGenerator.generatePlaintext(option.mailgenContent);
    const emailHtml=mailGenerator.generate(option.mailgenContent);
const trasporter=nodemailer.createTransport({
    host:process.env.MAILTRAP_SMTP_HOST,
    port:process.env.MAILTRAP_SMTP_PORT,
    auth:{
        user:process.env.MAILTRAP_SMTP_USER,
        pass:process.env.MAILTRAP_SMTP_PASS
    }
})

const mail={
    from:"mail.taskmanager@example.com",
    to:option.email,
    subject:option.subject,
    text:emailTextual,
    html:emailHtml
}
try {
    await trasporter.sendMail(mail);
}
catch(error){
    console.error("Error sending email:",error);
}
}
const emailVerificationMailgenContent = (username, verificationUrl) => {
  return {
    body: {
      name: username,
      intro: "Welcome to our App! We're exicited to have you on board.",
      action: {
        instruction:
          "To verify your email, please click the following button below:",
        button: {
          color: "#22BC66",
          text: "Verify Email",
          link: verificationUrl,
        },
      },
      outro:
        "Need help? Just reply to this email, we're always happy to assist you.",
    },
  };
};

const forgotPasswordMailgenContent = (username, passwordResetUrl) => {
  return {
    body: {
      name: username,
      intro: "You have requested to reset your password. Please click the button below to proceed.",
      action: {
        instruction:
          "To reset your password, please click the following button below:",
        button: {
          color: "#22BC66",
          text: "Reset Password",
          link: passwordResetUrl,
        },
      },
      outro:
        "Need help? Just reply to this email, we're always happy to assist you.",
    },
  };
};

export {sendEmail,emailVerificationMailgenContent,forgotPasswordMailgenContent}