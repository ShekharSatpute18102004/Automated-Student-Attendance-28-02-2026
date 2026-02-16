const mongoose = require("mongoose");

let alphabets = "AaBbCcDdEeFfGgHhIiJjKkLlMmNnOoPpQqRrSsTtUuVvWwXxYyZz";

const classSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },

  description: {
    type: String,
    required: true
  },

  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  students: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  ],

  // ⭐ REQUIRED FOR ATTENDANCE — THIS MUST BE HERE
  studentDetails: {
    type: Array,
    default: []
  },

  dateCreated: {
    type: Date,
    default: Date.now
  },

  totLec: {
    type: Number,
    default: 0
  },

  classCode: {
    type: String,
    default: function generateCode() {
      let code = "";
      for (let i = 0; i < 8; i++) {
        let r = Math.floor(Math.random() * 10);
        if (r < 6) {
          code += alphabets[Math.floor(Math.random() * alphabets.length)];
        } else {
          code += Math.floor(Math.random() * 10);
        }
      }
      return code;
    }
  },

  colour: {
    type: String,
    default: ""
  }
});

module.exports = mongoose.model("Class", classSchema);
