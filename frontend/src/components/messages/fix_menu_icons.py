import re

with open('ChatWindow.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Exact string replacements for icons
# Only for the icons inside the menu
replacements = {
    '<LogOut size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />':
    '''<div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-400 shadow-sm border border-slate-100 dark:border-slate-600">
                                                        <LogOut size={18} className="stroke-[2]" />
                                                    </div>''',
    '<UserPlus size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />':
    '''<div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-400 shadow-sm border border-slate-100 dark:border-slate-600">
                                                        <UserPlus size={18} className="stroke-[2]" />
                                                    </div>''',
    '<Info size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />':
    '''<div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-400 shadow-sm border border-slate-100 dark:border-slate-600">
                                                        <Info size={18} className="stroke-[2]" />
                                                    </div>''',
    '<CheckCircle size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />':
    '''<div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-400 shadow-sm border border-slate-100 dark:border-slate-600">
                                                        <CheckCircle size={18} className="stroke-[2]" />
                                                    </div>''',
    '<BellOff size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />':
    '''<div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-400 shadow-sm border border-slate-100 dark:border-slate-600">
                                                        <BellOff size={18} className="stroke-[2]" />
                                                    </div>''',
    '<Hourglass size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />':
    '''<div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-400 shadow-sm border border-slate-100 dark:border-slate-600">
                                                        <Hourglass size={18} className="stroke-[2]" />
                                                    </div>''',
    '<XSquare size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />':
    '''<div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-400 shadow-sm border border-slate-100 dark:border-slate-600">
                                                        <XSquare size={18} className="stroke-[2]" />
                                                    </div>''',
    '<MinusCircle size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />':
    '''<div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-400 shadow-sm border border-slate-100 dark:border-slate-600">
                                                        <MinusCircle size={18} className="stroke-[2]" />
                                                    </div>''',
    '<Flag size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />':
    '''<div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-400 shadow-sm border border-slate-100 dark:border-slate-600">
                                                        <Flag size={18} className="stroke-[2]" />
                                                    </div>''',
    '<Contact size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />':
    '''<div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-400 shadow-sm border border-slate-100 dark:border-slate-600">
                                                        <Contact size={18} className="stroke-[2]" />
                                                    </div>''',
    '<MonitorUp size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />':
    '''<div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-400 shadow-sm border border-slate-100 dark:border-slate-600">
                                                        <MonitorUp size={18} className="stroke-[2]" />
                                                    </div>''',
    '<Calendar size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />':
    '''<div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-400 shadow-sm border border-slate-100 dark:border-slate-600">
                                                        <Calendar size={18} className="stroke-[2]" />
                                                    </div>''',
    '<Eraser size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />':
    '''<div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-400 shadow-sm border border-slate-100 dark:border-slate-600">
                                                        <Eraser size={18} className="stroke-[2]" />
                                                    </div>''',
    '<UserX size={20} className="text-red-500 stroke-[1.5]" />':
    '''<div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-400 shadow-sm border border-slate-100 dark:border-slate-600">
                                                        <UserX size={18} className="stroke-[2]" />
                                                    </div>'''
}

heart_search = '''<Heart
                                                        size={20}
                                                        className={cn(
                                                            "stroke-[1.5]",
                                                            isPinned ? "fill-red-500 text-red-500" : "text-slate-600 dark:text-slate-400"
                                                        )}
                                                    />'''

heart_replace = '''<div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-400 shadow-sm border border-slate-100 dark:border-slate-600">
                                                        <Heart
                                                            size={18}
                                                            className={cn(
                                                                "stroke-[2]",
                                                                isPinned ? "fill-red-500 text-red-500" : ""
                                                            )}
                                                        />
                                                    </div>'''
                                                    
# Exact blocks to move:
ann_report_btn = '''<button className="w-full text-left px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-white/5 flex items-center gap-3 text-slate-800 dark:text-slate-200 transition-colors cursor-pointer" onClick={() => { setShowMenuOptions(false); setShowReportModal(true); }}>
                                                <Flag size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />
                                                <span>Report community</span>
                                            </button>'''

norm_report_btn = '''<button className="w-full text-left px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-white/5 flex items-center gap-3 text-slate-800 dark:text-slate-200 transition-colors cursor-pointer" onClick={() => { setShowMenuOptions(false); setShowReportModal(true); }}>
                                                <Flag size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />
                                                <span>{isGroup ? "Report group" : "Report"}</span>
                                            </button>'''

norm_block_btn = '''{!isGroup && (
                                                <button className="w-full text-left px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-white/5 flex items-center gap-3 text-red-600 transition-colors cursor-pointer" onClick={() => { setShowMenuOptions(false); setShowBlockModal(true); }}>
                                                    <UserX size={20} className="text-red-500 stroke-[1.5]" />
                                                    <span>{isThisUserBlocked ? "Unblock" : "Block"}</span>
                                                </button>
                                            )}'''

# Make replacements in the menu block only
ann_start = content.find('{isAnnouncementGroup ? (')
norm_end = content.find('</div>\n                                    )}', ann_start)
menu_block = content[ann_start:norm_end]

# Extract buttons
menu_block = menu_block.replace(ann_report_btn, '')
menu_block = menu_block.replace(norm_report_btn, '')
menu_block = menu_block.replace(norm_block_btn, '')

# Also remove dividers if any to place a new one at the end
div_line = '<div className="h-px bg-slate-100 dark:bg-slate-800 my-1"></div>'
menu_block = menu_block.replace(div_line, '')

# Split menu block to announcement group and normal group to move them individually
split_idx = menu_block.find(') : (')
ann_part = menu_block[:split_idx]
norm_part = menu_block[split_idx:]

ann_append = f'''
                                            {div_line}
                                            {ann_report_btn}
                                        </>'''
ann_part = ann_part.replace('</>', ann_append)

norm_append = f'''
                                            {div_line}
                                            {norm_report_btn}
                                            {norm_block_btn}
                                        </>'''
norm_part = norm_part.replace('</>', norm_append)

final_menu_block = ann_part + norm_part

# Do the icon replacements and add </div> to <span>
for s, r in replacements.items():
    final_menu_block = final_menu_block.replace(s, r)
final_menu_block = final_menu_block.replace(heart_search, heart_replace)

final_menu_block = re.sub(r'(<span>.*?</span>\s*)</button>', r'\1</div>\n                                            </button>', final_menu_block)

new_content = content[:ann_start] + final_menu_block + content[norm_end:]

with open('ChatWindow.tsx', 'w', encoding='utf-8') as f:
    f.write(new_content)
