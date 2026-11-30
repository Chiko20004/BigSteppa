/** Placeholder for tabs that aren't built yet. */
export function ComingNext({ title, text }: { title: string; text: string }) {
  return (
    <div className="px-5 pt-4">
      <h1 className="text-[30px] leading-none font-black tracking-tight [font-stretch:62%]">{title}</h1>
      <p className="mt-3 max-w-sm text-muted">{text}</p>
    </div>
  )
}
