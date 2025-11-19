
import React, { useState, useEffect } from 'react';
import { Question, BloomLevel } from '../types';
import SolutionDisplay from './SolutionDisplay';
import EditIcon from './EditIcon';

const bloomLevelColors: Record<BloomLevel, string> = {
  [BloomLevel.Nho]: 'bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-300',
  [BloomLevel.Hieu]: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300',
  [BloomLevel.VanDung]: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300',
  [BloomLevel.PhanTich]: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
  [BloomLevel.TongHop]: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300',
  [BloomLevel.DanhGia]: 'bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-300',
};

interface QuestionCardProps {
  question: Question;
  onUpdate: (updatedQuestion: Question) => void;
}

const QuestionCard: React.FC<QuestionCardProps> = ({ question, onUpdate }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedQuestion, setEditedQuestion] = useState<Question>(question);

  useEffect(() => {
    setEditedQuestion(question);
  }, [question]);
  
  const badgeColor = bloomLevelColors[question.muc_do_bloom] || 'bg-gray-100 text-gray-800';

  const handleSave = () => {
    onUpdate(editedQuestion);
    setIsEditing(false);
  };
  
  const handleCancel = () => {
    setEditedQuestion(question);
    setIsEditing(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setEditedQuestion(prev => ({...prev, [name]: value}));
  };

  if (isEditing) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-lg shadow-md p-6 border border-sky-500 dark:border-sky-400">
        <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Câu hỏi</label>
        <textarea
          name="cau_hoi"
          value={editedQuestion.cau_hoi}
          onChange={handleInputChange}
          className="w-full p-2 bg-slate-50 dark:bg-slate-900/50 rounded-md border border-slate-300 dark:border-slate-600 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-colors duration-200"
          rows={4}
        />

        <div className="grid sm:grid-cols-3 gap-4 my-4">
           <div>
              <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Mức độ</label>
              <select name="muc_do_bloom" value={editedQuestion.muc_do_bloom} onChange={handleInputChange} className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm p-2 text-left focus:outline-none focus:ring-1 focus:ring-sky-500 focus:border-sky-500 sm:text-sm transition">
                {Object.values(BloomLevel).map(level => <option key={level} value={level}>{level}</option>)}
              </select>
           </div>
           <div>
              <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Môn học</label>
              <input type="text" name="mon_hoc" value={editedQuestion.mon_hoc} onChange={handleInputChange} className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm p-2 focus:outline-none focus:ring-1 focus:ring-sky-500 focus:border-sky-500 sm:text-sm transition" />
           </div>
           <div>
              <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Chủ đề</label>
              <input type="text" name="chu_de" value={editedQuestion.chu_de} onChange={handleInputChange} className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm p-2 focus:outline-none focus:ring-1 focus:ring-sky-500 focus:border-sky-500 sm:text-sm transition" />
           </div>
        </div>
        
        {editedQuestion.giai_chi_tiet !== undefined && (
          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
            <label className="block text-sm font-semibold text-sky-600 dark:text-sky-400 mb-2">Lời giải chi tiết</label>
            <textarea
              name="giai_chi_tiet"
              value={editedQuestion.giai_chi_tiet}
              onChange={handleInputChange}
              className="w-full p-2 bg-slate-50 dark:bg-slate-900/50 rounded-md border border-slate-300 dark:border-slate-600 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-colors duration-200"
              rows={8}
            />
          </div>
        )}
        
        <div className="mt-6 flex items-center justify-end gap-4">
            <button onClick={handleCancel} className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-transparent rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">Hủy</button>
            <button onClick={handleSave} className="px-4 py-2 text-sm font-medium text-white bg-sky-500 rounded-md shadow-sm hover:bg-sky-600 transition-colors">Lưu</button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-lg shadow-md p-6 border border-slate-200 dark:border-slate-700 transition-all hover:shadow-lg hover:border-sky-500/50 relative">
      <button 
        onClick={() => setIsEditing(true)}
        className="absolute top-3 right-3 p-2 text-slate-400 hover:text-sky-500 dark:hover:text-sky-400 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
        aria-label="Chỉnh sửa câu hỏi"
      >
        <EditIcon className="w-5 h-5" />
      </button>

      <div className="mb-4 pr-8">
        <SolutionDisplay content={question.cau_hoi} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-4">
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${badgeColor}`}>
          {question.muc_do_bloom}
        </span>
        <div className="flex flex-col sm:flex-row sm:items-center text-xs font-medium text-slate-500 dark:text-slate-400 gap-x-4 gap-y-1 text-right">
            {question.mon_hoc && (
              <span>
                Môn học: <span className="font-semibold">{question.mon_hoc}</span>
              </span>
            )}
            {question.chu_de && (
              <span>
                Chủ đề: <span className="font-semibold">{question.chu_de}</span>
              </span>
            )}
        </div>
      </div>
       {question.giai_chi_tiet && (
        <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700">
            <h4 className="text-sm font-semibold text-sky-600 dark:text-sky-400 mb-2">Lời giải chi tiết</h4>
            <SolutionDisplay content={question.giai_chi_tiet} />
        </div>
      )}
    </div>
  );
};

export default QuestionCard;