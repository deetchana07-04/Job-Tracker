const questions = require('../data/questionBank');
const SavedQuestion = require('../models/SavedQuestion');

exports.list = async (req, res) => {
  const { category, q } = req.query;
  const filter = {};
  if (category) filter.category = String(category);
  if (q) {
    const term = String(q).toLowerCase();
    return res.json(questions
      .filter((question) => (!filter.category || question.category === filter.category)
        && `${question.question} ${question.guidance}`.toLowerCase().includes(term)));
  }
  res.json(questions.filter((question) => !filter.category || question.category === filter.category));
};

exports.saved = async (req, res) => {
  const saved = await SavedQuestion.find({ owner: req.auth.userId }).sort({ createdAt: -1 });
  const ids = new Set(saved.map((item) => item.questionId));
  res.json(questions.filter((question) => ids.has(question.id)));
};

exports.save = async (req, res) => {
  const { questionId } = req.body || {};
  if (!questions.some((question) => question.id === questionId)) {
    return res.status(404).json({ message: 'Question not found' });
  }
  const saved = await SavedQuestion.create({ owner: req.auth.userId, questionId });
  res.status(201).json({ questionId: saved.questionId });
};

exports.remove = async (req, res) => {
  const saved = await SavedQuestion.findOneAndDelete({
    owner: req.auth.userId,
    questionId: req.params.questionId,
  });
  if (!saved) return res.status(404).json({ message: 'Saved question not found' });
  res.json({ message: 'Question removed from saved list' });
};
