const { Schema, model } = require('mongoose');

// Stage 4 mein har AI reply ki jaankari yahan save hogi
module.exports = model('AIMessageMeta', new Schema({
  post: { type: Schema.Types.ObjectId, ref: 'Post', required: true },
  modelUsed: { type: String, required: true },
  tokens: { type: Number, default: 0 },
  latencyMs: { type: Number, default: 0 },
}, { timestamps: true }));
