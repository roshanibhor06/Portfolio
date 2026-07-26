require("dotenv").config();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const Admin = require("./Admin");
const auth = require("./middleware/auth");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const nodemailer = require("nodemailer");

const Message = require("./Message");

const app = express();

app.use(cors());
app.use(express.json());

// MongoDB Connection

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log(err));

// Email Configuration

const transporter = nodemailer.createTransport({
  service: "gmail",

  auth: {
    user: process.env.EMAIL_USER,

    pass: process.env.EMAIL_PASS,
  },
});

// Contact Form

app.post("/contact", async (req, res) => {
  try {
    const { name, email, message } = req.body;

    console.log(req.body);

    const newMessage = new Message({
      name,
      email,
      message,
    });

    await newMessage.save();

    // Email to You

    await transporter.sendMail({
      from: process.env.EMAIL_USER,

      to: process.env.EMAIL_USER,

      subject: "📩 New Portfolio Contact",

      html: `

            <h2>Someone contacted you</h2>

            <p><b>Name :</b> ${name}</p>

            <p><b>Email :</b> ${email}</p>

            <p><b>Message :</b></p>

            <p>${message}</p>

            `,
    });

    // Auto Reply

    await transporter.sendMail({
      from: process.env.EMAIL_USER,

      to: email,

      subject: "Thank You for Contacting Me",

      html: `

            <h2>Hello ${name} 👋</h2>

            <p>Thank you for contacting me through my Portfolio.</p>

            <p>I have received your message successfully.</p>

            <p>I will get back to you soon.</p>

            <br>

            <h3>Regards,</h3>

            <h3>Roshani Bhor</h3>

            `,
    });

    res.json({
      success: true,

      message: "Message Sent Successfully",
    });
  } catch (err) {
    console.log(err);

    res.status(500).json({
      success: false,

      message: "Server Error",
    });
  }
});

app.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const admin = await Admin.findOne({ username });

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Invalid Username",
      });
    }

    const isMatch = await bcrypt.compare(password, admin.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid Password",
      });
    }

    const token = jwt.sign(
      {
        id: admin._id,
        username: admin.username,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "2h",
      },
    );

    res.json({
      success: true,
      token,
    });
  } catch (err) {
    console.log(err);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
});

// =========================
// ADMIN DASHBOARD API
// =========================

// Get All Messages
app.get("/messages", auth, async (req, res) => {
  try {
    const messages = await Message.find().sort({ createdAt: -1 });
    res.json(messages);
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
});

// Add Message (optional for admin compose)
app.post("/messages", auth, async (req, res) => {
  try {
    const newMessage = new Message(req.body);

    await newMessage.save();

    res.status(201).json(newMessage);
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
});

// Delete Message
app.delete("/messages/:id", auth, async (req, res) => {
  try {
    const message = await Message.findByIdAndDelete(req.params.id);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found",
      });
    }

    res.json({
      success: true,
      message: "Message Deleted Successfully",
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
});

// Toggle Star
app.patch("/messages/star/:id", auth, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found",
      });
    }

    message.starred = !message.starred;

    await message.save();

    res.json({
      success: true,
      message,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
});

// Mark Read / Unread
app.patch("/messages/read/:id", auth, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found",
      });
    }

    message.status = req.body.status;

    await message.save();

    res.json({
      success: true,
      message,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
});

// Reply to Message
app.post("/messages/reply/:id", auth, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found",
      });
    }

    message.replies.push(req.body);

    await message.save();

    res.json({
      success: true,
      message,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
});

app.listen(process.env.PORT, () => {
  console.log(`Server Running On http://localhost:${process.env.PORT}`);
});

async function createDefaultAdmin() {
  try {
    const admin = await Admin.findOne({ username: "admin" });

    if (!admin) {
      const hashedPassword = await bcrypt.hash("admin123", 10);

      await Admin.create({
        username: "admin",
        password: hashedPassword,
      });

      console.log("✅ Default Admin Created");
      console.log("Username: admin");
      console.log("Password: admin123");
    }
  } catch (err) {
    console.log(err);
  }
}

createDefaultAdmin();
