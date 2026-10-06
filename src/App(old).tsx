import { useState } from 'react';
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import { sendReq, streamReq } from './api/helper'

function App() {
  const [inputBody, setInputBody] = useState("");
  const [outputText, setOutput] = useState("")

  const onSubmit = async (event: any) => {
    event.preventDefault();
   // const response: any = await sendReq(inputBody);
    //setOutput(response.text());
    const stream: any = await streamReq(inputBody);
    for await (const chunk of stream) {
      const chunkText = chunk.text();
      setOutput((lastText) => lastText + chunkText);
    }
  }

  return (
    <>
      <section id="center">
        <h1>haha physics go brrr</h1>
        <label>Talk to the ai </label>
        <h2>{inputBody}</h2>
        <form onSubmit={onSubmit}>
          <input
            type="text"
            value={inputBody}
            onChange={(e) => setInputBody(e.target.value)}
            placeholder="Press Enter to submit"
          />
          <button type="submit">Submit</button>
        </form>


        <label>Ai said:</label>
        <ReactMarkdown
          remarkPlugins={[remarkMath]}
          rehypePlugins={[rehypeKatex]}
        >
          {outputText}
        </ReactMarkdown>

      </section>
    </>
  )
}

export default App
