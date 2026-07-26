const mongoose = require("mongoose");

const ReplySchema = new mongoose.Schema({
  author: String,
  time: String,
  text: String,
});

const MessageSchema = new mongoose.Schema(
  {
    name: String,

    email: String,

    message: String,

    category: {
      type: String,
      default: "General",
    },

    priority: {
      type: String,
      default: "Medium",
    },

    status: {
      type: String,
      default: "unread",
    },

    timestamp: {
      type: String,
      default: "Just now",
    },

    starred: {
      type: Boolean,
      default: false,
    },

    replies: [ReplySchema],
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Message", MessageSchema);
