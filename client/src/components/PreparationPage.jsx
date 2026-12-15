import { useEffect, useState } from 'react';
import { api } from '../api';

const CATEGORIES = [
  'Technical',
  'HR',
  'Aptitude',
  'Programming',
  'Database & SQL',
  'OOP',
  'Data Structures & Algorithms',
  'Company Preparation',
];

export default function PreparationPage() {
  const [category, setCategory] = useState('');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [savedIds, setSavedIds] = useState(new Set());
  const [revealed, setRevealed] = useState(new Set());
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    try {
      setError('');
      const [allQuestions, savedQuestions] = await Promise.all([
        api.getQuestions(),
        api.getSavedQuestions(),
      ]);
      const source = showSavedOnly ? savedQuestions : allQuestions;
      setQuestions(category ? source.filter((question) => question.category === category) : source);
      setSavedIds(new Set(savedQuestions.map((question) => question.id)));
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  useEffect(() => { load(); }, [category, showSavedOnly]);

  const toggleSaved = async (question) => {
    try {
      if (savedIds.has(question.id)) {
        await api.removeQuestion(question.id);
        setSavedIds((current) => {
          const next = new Set(current);
          next.delete(question.id);
          return next;
        });
        if (showSavedOnly) setQuestions((current) => current.filter((item) => item.id !== question.id));
        setNotice('Question removed from saved questions.');
      } else {
        await api.saveQuestion(question.id);
        setSavedIds((current) => new Set(current).add(question.id));
        setNotice('Question saved for practice.');
      }
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const toggleGuidance = (questionId) => {
    setRevealed((current) => {
      const next = new Set(current);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  };

  return (
    <section className="page-content">
      <div className="page-heading">
        <div><h1>Interview Preparation</h1><p>Practice common questions and save the ones you want to revisit.</p></div>
      </div>
      {error && <div className="alert">{error}</div>}
      {notice && <div className="notice">{notice}</div>}
      <div className="toolbar application-toolbar">
        <label className="category-filter">Question category
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">All categories</option>
            {CATEGORIES.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <button className={`btn ${showSavedOnly ? 'primary' : ''}`} onClick={() => setShowSavedOnly((current) => !current)}>
          {showSavedOnly ? 'Browse all questions' : 'Show saved questions'}
        </button>
      </div>
      <div className="question-list">
        {questions.map((question) => (
          <article className="question-card" key={question.id}>
            <div className="question-category">{question.category}</div>
            <h2>{question.question}</h2>
            {revealed.has(question.id) && <p className="question-guidance">{question.guidance}</p>}
            <div className="question-actions">
              <button className="btn small" onClick={() => toggleGuidance(question.id)}>
                {revealed.has(question.id) ? 'Hide guidance' : 'Show guidance'}
              </button>
              <button className="btn small" onClick={() => toggleSaved(question)}>
                {savedIds.has(question.id) ? 'Remove saved' : 'Save question'}
              </button>
            </div>
          </article>
        ))}
        {questions.length === 0 && <p className="empty inline-empty">No questions in this category yet.</p>}
      </div>
    </section>
  );
}
