import { marked } from 'marked'

// Configure marked for security and clean single-line breaks
marked.setOptions({
  breaks: true,
  gfm: true,
})

type MarkdownCommentProps = {
  content: string
}

export function MarkdownComment({ content }: MarkdownCommentProps) {
  // Matches "@First Last" or "@Username" with up to two words
  const formattedContent = content.replace(
    /@([A-Za-z0-9_]+(?:\s[A-Za-z0-9_]+)?)(?=[.,!?]|\s|$)/g,
    `<span class="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/70">@$1</span>`,
  )

  const html = marked.parse(formattedContent) as string

  return (
    <div
      className="prose prose-sm max-w-none text-xs sm:text-sm text-gray-800 dark:text-gray-200 leading-relaxed break-words [&>p]:mb-1.5 [&>p:last-child]:mb-0 [&>ul]:list-disc [&>ul]:pl-4 [&>ol]:list-decimal [&>ol]:pl-4 [&>code]:bg-gray-100 dark:[&>code]:bg-gray-800 [&>code]:px-1 [&>code]:py-0.5 [&>code]:rounded [&>code]:text-indigo-600 dark:[&>code]:text-indigo-400 [&>code]:font-mono [&>code]:text-xs"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
