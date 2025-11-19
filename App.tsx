
import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { Question, BloomLevel } from './types';
import { analyzeExam, generateSolutions } from './services/geminiService';
import { extractTextFromPdf } from './services/pdfService';
import { exportSolutionsToPdf } from './services/exportService';
import { initGoogleClient, saveAnalysisToDrive } from './services/googleDriveService';
import QuestionCard from './components/QuestionCard';
import Spinner from './components/Spinner';
import GoogleDriveIcon from './components/GoogleDriveIcon';
import PdfUploader from './components/PdfUploader';
import PdfIcon from './components/PdfIcon';


const sampleExam = `ĐỀ KIỂM TRA MÔN LỊCH SỬ
Câu 1: Trình bày nguyên nhân dẫn đến cuộc khởi nghĩa Hai Bà Trưng.
Câu 2: Kể tên các triều đại phong kiến Việt Nam từ thế kỷ X đến XIX.
Câu 3: So sánh chính sách cai trị của nhà Nguyễn và thực dân Pháp.
Câu 4: Đánh giá vai trò của vua Quang Trung trong lịch sử dân tộc.

ĐỀ KIỂM TRA MÔN TOÁN
Câu 5: Giải phương trình $\\sin(2x) = 1/2$.
Câu 6: Tính thể tích khối chóp S.ABCD có đáy là hình vuông cạnh a, SA vuông góc với đáy và SA = a.
Câu 7: Viết phương trình hóa học của phản ứng: $\\ce{Fe + H2SO4 -> FeSO4 + H2}$ (loãng).`;

const App: React.FC = () => {
    const [examText, setExamText] = useState<string>('');
    const [questions, setQuestions] = useState<Question[] | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [pdfFile, setPdfFile] = useState<File | null>(null);
    const [isExtractingText, setIsExtractingText] = useState<boolean>(false);

    const [isGeneratingSolutions, setIsGeneratingSolutions] = useState<boolean>(false);
    const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);

    const [filterSubject, setFilterSubject] = useState<string>('all');
    const [filterBloom, setFilterBloom] = useState<string>('all');
    const [filterTopic, setFilterTopic] = useState<string>('all');

    const [isGapiReady, setIsGapiReady] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    
    useEffect(() => {
        initGoogleClient(() => setIsGapiReady(true));
    }, []);

    const resetState = () => {
        setError(null);
        setQuestions(null);
        setSaveStatus(null);
        setFilterSubject('all');
        setFilterBloom('all');
        setFilterTopic('all');
    };

    const handleFileSelect = useCallback(async (file: File) => {
        resetState();
        setPdfFile(file);
        setExamText('');
        setIsExtractingText(true);
        setError(null);
        try {
            const text = await extractTextFromPdf(file);
            setExamText(text);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Không thể đọc file PDF.');
            setPdfFile(null);
        } finally {
            setIsExtractingText(false);
        }
    }, []);

    const handleAnalyzeClick = useCallback(async () => {
        if (!examText.trim()) {
            setError('Vui lòng nhập nội dung hoặc tải lên file PDF để phân tích.');
            return;
        }
        setIsLoading(true);
        resetState();
        try {
            const result = await analyzeExam(examText);
            setQuestions(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Đã xảy ra lỗi không xác định.');
        } finally {
            setIsLoading(false);
        }
    }, [examText]);
    
    const handleUseSample = () => {
        resetState();
        setPdfFile(null);
        setExamText(sampleExam);
    };

    const handleGenerateSolutions = useCallback(async () => {
        if (!questions || questions.length === 0) return;

        setIsGeneratingSolutions(true);
        setError(null);
        try {
            const questionTexts = questions.map(q => q.cau_hoi);
            const solutions = await generateSolutions(questionTexts);

            if (solutions.length === questions.length) {
                const updatedQuestions = questions.map((q, index) => ({
                    ...q,
                    giai_chi_tiet: solutions[index],
                }));
                setQuestions(updatedQuestions);
            } else {
                throw new Error("Số lượng lời giải trả về không khớp với số câu hỏi.");
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Đã xảy ra lỗi khi tạo lời giải.');
        } finally {
            setIsGeneratingSolutions(false);
        }
    }, [questions]);

    const handleUpdateQuestion = (index: number, updatedQuestion: Question) => {
        setQuestions(prevQuestions => {
            if (!prevQuestions) return null;
            const newQuestions = [...prevQuestions];
            newQuestions[index] = updatedQuestion;
            return newQuestions;
        });
    };
    
    const hasSolutions = useMemo(() => questions && questions.length > 0 && !!questions[0].giai_chi_tiet, [questions]);
    
    const handleExportPdf = async () => {
        if (!questions || !hasSolutions) return;
        setIsExportingPdf(true);
        try {
            const subject = filterSubject !== 'all' ? filterSubject : (subjects[0] || "Exam");
            await exportSolutionsToPdf(filteredQuestions, subject);
        } catch (error) {
            console.error("Failed to export PDF:", error);
            setError("Không thể xuất file PDF. Vui lòng thử lại.");
        } finally {
            setIsExportingPdf(false);
        }
    };

    const handleSaveToDrive = async () => {
        if (!questions || questions.length === 0) return;
        setIsSaving(true);
        setSaveStatus(null);
        try {
            const successMessage = await saveAnalysisToDrive(questions, pdfFile);
            setSaveStatus({ message: successMessage, type: 'success' });
        } catch (err: any) {
            let errorMessage = 'Không thể lưu vào Google Drive. Vui lòng thử lại.';
            if (err.error === 'popup_closed_by_user') {
                errorMessage = 'Cửa sổ đăng nhập đã bị đóng. Vui lòng thử lại.';
            } else if (err.message) {
                 errorMessage = err.message;
            }
            setSaveStatus({ message: errorMessage, type: 'error' });
        } finally {
            setIsSaving(false);
        }
    };

    const subjects = useMemo(() => questions ? [...new Set(questions.map(q => q.mon_hoc).filter(Boolean))] : [], [questions]);
    const bloomLevels = Object.values(BloomLevel);
    const topics = useMemo(() => questions ? [...new Set(questions.map(q => q.chu_de).filter(Boolean))] : [], [questions]);

    const filteredQuestions = useMemo(() => {
        if (!questions) return [];
        return questions.filter(q => {
            const subjectMatch = filterSubject === 'all' || q.mon_hoc === filterSubject;
            const bloomMatch = filterBloom === 'all' || q.muc_do_bloom === filterBloom;
            const topicMatch = filterTopic === 'all' || q.chu_de === filterTopic;
            return subjectMatch && bloomMatch && topicMatch;
        });
    }, [questions, filterSubject, filterBloom, filterTopic]);
    
    const selectClassName = "w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm pl-3 pr-10 py-2 text-left cursor-default focus:outline-none focus:ring-1 focus:ring-sky-500 focus:border-sky-500 sm:text-sm transition";

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-sans">
            <header className="bg-white dark:bg-slate-800/50 shadow-sm sticky top-0 backdrop-blur-md z-10">
                 <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                        <svg className="h-8 w-8 text-sky-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                        </svg>
                        <h1 className="text-xl font-bold text-slate-800 dark:text-slate-200">
                            Trợ lý Phân tích Đề thi
                        </h1>
                    </div>
                </div>
            </header>

            <main className="container mx-auto p-4 sm:p-6 lg:p-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Input Section */}
                    <div className="flex flex-col space-y-4">
                        <h2 className="text-2xl font-semibold text-slate-700 dark:text-slate-300">Nội dung đề thi</h2>
                        <div className="bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 flex-grow flex flex-col gap-4">
                           <PdfUploader onFileSelect={handleFileSelect} isLoading={isExtractingText} disabled={isLoading} />
                           {pdfFile && !isExtractingText && (
                               <div className="flex items-center justify-between bg-slate-100 dark:bg-slate-700/50 p-2 rounded-md text-sm">
                                   <span className="font-medium text-slate-700 dark:text-slate-300 truncate pr-2">{pdfFile.name}</span>
                                   <button onClick={() => { setPdfFile(null); setExamText(''); }} className="text-slate-500 hover:text-red-500 dark:hover:text-red-400 p-1 rounded-full transition-colors">
                                       <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                                   </button>
                               </div>
                           )}
                           <textarea value={examText} onChange={(e) => { setExamText(e.target.value); setPdfFile(null); }} placeholder="Hoặc dán nội dung vào đây..." className="w-full flex-grow p-3 bg-slate-50 dark:bg-slate-900/50 rounded-md border border-slate-300 dark:border-slate-600 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-colors duration-200 resize-none" rows={10} disabled={isLoading || isExtractingText} />
                            <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                                <button onClick={handleUseSample} className="w-full sm:w-auto px-4 py-2 text-sm font-medium text-sky-600 dark:text-sky-400 bg-sky-100 dark:bg-sky-900/50 rounded-md hover:bg-sky-200 dark:hover:bg-sky-800/70 transition-colors disabled:opacity-50" disabled={isLoading || isExtractingText}>Dùng dữ liệu mẫu</button>
                                <button onClick={handleAnalyzeClick} className="w-full sm:w-auto flex items-center justify-center px-6 py-3 text-base font-semibold text-white bg-sky-500 rounded-lg shadow-md hover:bg-sky-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 disabled:bg-sky-300 dark:disabled:bg-sky-700 transition-all" disabled={isLoading || isExtractingText || !examText.trim()}>
                                    {isLoading ? <Spinner /> : 'Phân tích'}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Output Section */}
                    <div className="flex flex-col space-y-4">
                         <div className="flex flex-wrap items-center justify-between gap-y-4 gap-x-2">
                            <h2 className="text-2xl font-semibold text-slate-700 dark:text-slate-300">Kết quả phân tích</h2>
                             <div className="flex items-center gap-2 flex-wrap">
                                {questions && questions.length > 0 && !hasSolutions && (
                                    <button onClick={handleGenerateSolutions} disabled={isGeneratingSolutions} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-500 rounded-md shadow-sm hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                                        {isGeneratingSolutions ? <Spinner /> : 'Giải chi tiết'}
                                    </button>
                                )}
                                {hasSolutions && (
                                    <button onClick={handleExportPdf} disabled={isExportingPdf} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700/50 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm hover:bg-slate-50 dark:hover:bg-slate-600/50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                                        {isExportingPdf ? <Spinner /> : <PdfIcon className="w-5 h-5" />}
                                        <span>{isExportingPdf ? 'Đang xuất...' : 'Xuất ra PDF'}</span>
                                    </button>
                                )}
                                {questions && questions.length > 0 && (
                                    <button onClick={handleSaveToDrive} disabled={!isGapiReady || isSaving} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700/50 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm hover:bg-slate-50 dark:hover:bg-slate-600/50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                                        {isSaving ? <Spinner /> : <GoogleDriveIcon className="w-5 h-5" />}
                                        <span>{isSaving ? 'Đang lưu...' : 'Lưu vào Drive'}</span>
                                    </button>
                                )}
                            </div>
                        </div>
                        <div className="bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 min-h-[300px] flex flex-col">
                           {saveStatus && ( <div className={`p-3 mb-4 rounded-md text-sm ${saveStatus.type === 'success' ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300' : 'bg-rose-50 text-rose-800 dark:bg-rose-900/30 dark:text-rose-300'}`}>{saveStatus.message}</div> )}
                            {isLoading || isGeneratingSolutions ? (
                                <div className="flex-grow flex flex-col items-center justify-center text-slate-500 dark:text-slate-400">
                                    <Spinner />
                                    <p className="mt-4">{isLoading ? 'AI đang phân tích đề thi...' : 'AI đang tạo lời giải chi tiết...'}</p>
                                </div>
                            ) : error ? (
                                <div className="flex-grow flex items-center justify-center text-center text-red-500 bg-red-50 dark:bg-red-900/20 p-4 rounded-md"><p>Lỗi: {error}</p></div>
                            ) : questions ? (
                                <>
                                    {questions.length > 0 ? (
                                        <>
                                            <div className="mb-2 text-right"><span className="text-sm font-medium text-slate-500 dark:text-slate-400">Hiển thị {filteredQuestions.length} / {questions.length} câu hỏi</span></div>
                                            <div className="mb-6 p-4 bg-slate-100 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                                    <div>
                                                        <label htmlFor="subject-filter" className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Môn học</label>
                                                        <select id="subject-filter" value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)} className={selectClassName}>
                                                            <option value="all">Tất cả</option>{subjects.map(s => <option key={s} value={s}>{s}</option>)}
                                                        </select>
                                                    </div>
                                                    <div>
                                                        <label htmlFor="bloom-filter" className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Mức độ</label>
                                                        <select id="bloom-filter" value={filterBloom} onChange={(e) => setFilterBloom(e.target.value)} className={selectClassName}>
                                                            <option value="all">Tất cả</option>{bloomLevels.map(b => <option key={b} value={b}>{b}</option>)}
                                                        </select>
                                                    </div>
                                                    <div>
                                                        <label htmlFor="topic-filter" className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Chủ đề</label>
                                                        <select id="topic-filter" value={filterTopic} onChange={(e) => setFilterTopic(e.target.value)} className={selectClassName}>
                                                            <option value="all">Tất cả</option>{topics.map(t => <option key={t} value={t}>{t}</option>)}
                                                        </select>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="space-y-4">
                                                {filteredQuestions.map((q) => {
                                                    const originalIndex = questions ? questions.findIndex(origQ => origQ === q) : -1;
                                                    if (originalIndex === -1) return null;
                                                    return (
                                                        <QuestionCard 
                                                            key={originalIndex} 
                                                            question={q} 
                                                            onUpdate={(updatedQ) => handleUpdateQuestion(originalIndex, updatedQ)} 
                                                        />
                                                    );
                                                })}
                                            </div>
                                        </>
                                    ) : ( <div className="flex-grow flex flex-col items-center justify-center text-center text-slate-500 dark:text-slate-400"><p>Không tìm thấy câu hỏi nào trong nội dung đã cung cấp.</p></div> )}
                                </>
                            ) : (
                                <div className="flex-grow flex flex-col items-center justify-center text-center text-slate-500 dark:text-slate-400">
                                     <svg className="h-12 w-12 text-slate-400 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.042 21.672L13.684 16.6m0 0l-2.51 2.225.569-2.474-1.7-1.657 2.53-.369L12 13.48l1.124 2.311 2.53.369-1.7 1.657.569 2.474L13.684 16.6zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                    <h3 className="text-lg font-semibold">Sẵn sàng phân tích</h3>
                                    <p className="mt-1 max-w-md">Kết quả phân loại câu hỏi theo thang Bloom sẽ được hiển thị ở đây.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default App;