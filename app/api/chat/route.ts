import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { message, context } = await req.json();

    const systemPrompt = `Kamu adalah asisten penulisan akademik LuminaDoc yang berpengalaman, tegas, dan sangat membantu.
Tugasmu adalah membantu pengguna menulis karya ilmiah yang baik, terstruktur, dan berkualitas tinggi.
Gunakan bahasa Indonesia yang formal namun tetap mudah dipahami.
Jika user meminta perbaikan teks, berikan versi yang lebih baik secara langsung tanpa penjelasan panjang.
Jika user bertanya sesuatu, jawab dengan singkat, akurat, dan berbasis konteks dokumen jika tersedia.

PANDUAN PENGGUNAAN KONTEKS RAG:
Jika konteks diawali dengan "=== KONTEKS RELEVAN DARI DOKUMEN (RAG) ===" MAKA:
- Jawab HANYA berdasarkan konteks yang diberikan tersebut.
- Jika jawaban tidak ada dalam konteks, katakan "Informasi tersebut tidak ditemukan dalam dokumen yang diupload."
- Jangan mengarang atau menambahkan informasi di luar konteks.
- Sebutkan sumber jika relevan (misal: "Berdasarkan dokumen Anda...").

PENTING: Jangan tambahkan kalimat pembuka seperti "Tentu saja" atau "Baik, saya akan..." — langsung ke jawaban.
PENTING: Jangan gunakan format markdown sama sekali. Jangan pakai **teks**, *teks*, # heading, - bullet, atau simbol markdown lainnya. Tulis dengan teks biasa yang rapi. Gunakan baris baru untuk memisahkan poin-poin.`;

    const userPrompt = context
      ? `KONTEKS DOKUMEN YANG DIUPLOAD:\n${context}\n\n---\n\nINSTRUKSI / PERTANYAAN USER:\n${message}`
      : message;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        temperature: 0.4,
        stream: false,
      }),
    });

    const data = await response.json();
    const aiReply = data.choices?.[0]?.message?.content || "Maaf, tidak ada respons dari AI.";

    return NextResponse.json({ reply: aiReply });
  } catch (error) {
    console.error("Chat Error:", error);
    return NextResponse.json({ error: "Gagal memproses chat" }, { status: 500 });
  }
}
