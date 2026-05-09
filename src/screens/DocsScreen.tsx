import { GDD_MARKDOWN } from '@/content/gdd';
import Markdown from 'react-markdown';
import { Button } from '@/components/ui/Button';
import { ArrowLeft } from 'lucide-react';

interface Props {
  onBack: () => void;
}

export function DocsScreen({ onBack }: Props) {
  return (
    <div className="min-h-screen relative overflow-hidden bg-candy-gradient text-white">
      <div className="absolute top-[-60px] left-1/2 -translate-x-1/2 font-display text-[200px] font-black opacity-[0.05] pointer-events-none whitespace-nowrap">BANG BANG DOCS</div>
      
      <div className="min-h-screen p-6 max-w-4xl mx-auto flex flex-col h-screen relative z-10">
        <div className="py-4 flex-shrink-0">
          <Button variant="ghost" onClick={onBack} className="gap-2 -ml-4 glass-panel px-4 py-2 border-white/10 hover:bg-white/10 rounded-xl">
            <ArrowLeft className="w-5 h-5" /> Back to Menu
          </Button>
        </div>
        
        <div className="flex-1 overflow-y-auto pb-20 custom-scrollbar pr-4 glass-panel rounded-[32px] p-8 border-2 border-white/20 shadow-2xl">
          <div className="prose prose-invert max-w-none">
            <div className="markdown-body text-white/90 font-sans tracking-wide">
              <Markdown components={{
                h1: ({node, ...props}) => <h1 className="text-4xl md:text-5xl font-display font-black text-white mb-8 tracking-wide drop-shadow-md" {...props} />,
                h2: ({node, ...props}) => <h2 className="text-2xl font-display font-black text-candy-gold mt-10 mb-4 border-b-2 border-white/10 pb-2 uppercase tracking-wide drop-shadow-sm" {...props} />,
                h3: ({node, ...props}) => <h3 className="text-xl font-bold text-candy-pink mt-8 mb-3 uppercase tracking-tight" {...props} />,
                p: ({node, ...props}) => <p className="mb-4 leading-relaxed text-sm opacity-90" {...props} />,
                ul: ({node, ...props}) => <ul className="list-disc pl-6 mb-4 space-y-2 text-sm opacity-90" {...props} />,
                li: ({node, ...props}) => <li className="text-white/90" {...props} />,
                strong: ({node, ...props}) => <strong className="text-candy-orange font-bold px-1 py-0.5 rounded bg-white/10" {...props} />,
              }}>
                {GDD_MARKDOWN}
              </Markdown>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
