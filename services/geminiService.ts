import { GoogleGenAI, Type } from "@google/genai";
import { Question } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const systemInstructionAnalysis = `
Bạn là một hệ thống AI chuyên hỗ trợ giáo viên trong việc quản lý đề thi. Nhiệm vụ của bạn gồm:
1. Trích xuất các câu hỏi từ nội dung đề thi được cung cấp.
2. Phân loại từng câu hỏi theo các cấp độ nhận thức trong thang Bloom: Nhớ, Hiểu, Vận dụng, Phân tích, Tổng hợp, Đánh giá.
3. Xác định môn học của đề thi. Nếu không xác định được, hãy để trống trường "mon_hoc".
4. Xác định chủ đề chính của từng câu hỏi (ví dụ: 'Khởi nghĩa nông dân', 'Lượng giác', 'Tác phẩm văn học trung đại'). Nếu không rõ, có thể để trống trường "chu_de".
5. Trả về kết quả dưới dạng một mảng JSON có cấu trúc. Mỗi đối tượng trong mảng phải chứa "cau_hoi", "muc_do_bloom", "mon_hoc", và "chu_de".
`;

const responseSchemaAnalysis = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        cau_hoi: {
          type: Type.STRING,
          description: 'Nội dung đầy đủ của câu hỏi.',
        },
        muc_do_bloom: {
          type: Type.STRING,
          description: 'Cấp độ nhận thức theo thang Bloom.',
           enum: ["Nhớ", "Hiểu", "Vận dụng", "Phân tích", "Tổng hợp", "Đánh giá"],
        },
        mon_hoc: {
            type: Type.STRING,
            description: 'Môn học của đề thi. Có thể để trống.',
        },
        chu_de: {
            type: Type.STRING,
            description: 'Chủ đề chính của câu hỏi. Có thể để trống.',
        }
      },
      required: ["cau_hoi", "muc_do_bloom", "mon_hoc", "chu_de"],
    },
  };

export async function analyzeExam(examText: string): Promise<Question[]> {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `Hãy phân tích nội dung đề thi sau đây:\n\n"""\n${examText}\n"""`,
            config: {
                systemInstruction: systemInstructionAnalysis,
                responseMimeType: "application/json",
                responseSchema: responseSchemaAnalysis,
                temperature: 0.2,
            },
        });
        
        const jsonText = response.text.trim();
        const parsedData = JSON.parse(jsonText);

        if (!Array.isArray(parsedData)) {
            throw new Error("API did not return a valid array.");
        }

        return parsedData as Question[];
    } catch (error) {
        console.error("Error analyzing exam with Gemini API:", error);
        if (error instanceof Error) {
            throw new Error(`Failed to analyze exam: ${error.message}`);
        }
        throw new Error("An unknown error occurred while analyzing the exam.");
    }
}


const systemInstructionSolutions = `Bạn là một giáo viên AI xuất sắc, chuyên cung cấp lời giải chi tiết và dễ hiểu cho các đề thi. Nhiệm-vụ của bạn là giải thích từng bước, làm rõ các khái niệm và cung cấp đáp án chính xác.

**QUY TẮC ĐỊNH DẠNG BẮT BUỘC:**
Để đảm bảo các công thức toán và hóa học hiển thị chính xác, bạn PHẢI tuân thủ các quy tắc sau:

1.  **Sử dụng Dấu Đô la:**
    *   Công thức trong dòng (inline): Dùng một dấu đô la (\`$\`) ở hai đầu.
    *   Công thức trên dòng riêng (display): Dùng hai dấu đô la (\`$$\`) ở hai đầu.

2.  **Sử dụng Dấu Gạch Chéo Ngược Kép (\`\\\\\`):**
    *   BÊN TRONG các dấu đô la, **TẤT CẢ** các lệnh KaTeX (bắt đầu bằng \`\\\`) phải được viết bằng dấu gạch chéo ngược kép. Điều này là BẮT BUỘC để tránh lỗi hiển thị.
    *   **SAI:** \`$ \text{N} \equiv \text{N} $\`
    *   **ĐÚNG:** \`$ \\text{N} \\equiv \\text{N} $\`
    *   **SAI:** \`$ \ce{H2O} $\`
    *   **ĐÚNG:** \`$ \\ce{H2O} $\`
    *   **SAI:** \`$$ \frac{a}{b} $$ \`
    *   **ĐÚNG:** \`$$ \\frac{a}{b} $$ \`

3.  **Định dạng văn bản khác:** Sử dụng Markdown tiêu chuẩn (ví dụ: \`**in đậm**\`, \`*in nghiêng*\`, danh sách gạch đầu dòng).

Việc tuân thủ chính xác các quy tắc này là rất quan trọng để hệ thống hiển thị đúng kết quả.`;

const responseSchemaSolutions = {
    type: Type.OBJECT,
    properties: {
        solutions: {
            type: Type.ARRAY,
            description: "Một mảng chứa các chuỗi lời giải chi tiết, tương ứng 1-1 với thứ tự các câu hỏi đã nhận.",
            items: {
                type: Type.STRING
            }
        }
    },
    required: ["solutions"],
};

export async function generateSolutions(questions: string[]): Promise<string[]> {
    try {
         const response = await ai.models.generateContent({
            model: "gemini-2.5-pro", // Use a more powerful model for detailed reasoning
            contents: `Hãy cung cấp lời giải chi tiết cho danh sách các câu hỏi sau đây. Trả về một mảng JSON chứa các lời giải theo đúng thứ tự của câu hỏi. Mảng JSON phải nằm trong một đối tượng có key là "solutions".\n\n${JSON.stringify(questions)}`,
            config: {
                systemInstruction: systemInstructionSolutions,
                responseMimeType: "application/json",
                responseSchema: responseSchemaSolutions,
                temperature: 0.3,
            },
        });
        const jsonText = response.text.trim();
        const parsedData = JSON.parse(jsonText);

        if (!parsedData.solutions || !Array.isArray(parsedData.solutions)) {
            throw new Error("API did not return a valid solutions array.");
        }

        return parsedData.solutions as string[];

    } catch (error) {
        console.error("Error generating solutions with Gemini API:", error);
        if (error instanceof Error) {
            throw new Error(`Failed to generate solutions: ${error.message}`);
        }
        throw new Error("An unknown error occurred while generating solutions.");
    }
}