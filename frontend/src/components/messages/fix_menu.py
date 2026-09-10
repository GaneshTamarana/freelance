import re

with open('ChatWindow.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Function to wrap icon with circular background
def wrap_icon(match):
    icon_tag = match.group(0)
    # Remove stroke-[1.5] and add stroke-[2] if needed, or just wrap it
    icon_tag = re.sub(r'size=\{20\}', 'size={18}', icon_tag)
    # Ensure text color is standard slate
    icon_tag = re.sub(r'text-[a-z]+-\d+', 'text-slate-600 dark:text-slate-400', icon_tag)
    return f'<div className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-400 shadow-sm border border-slate-100 dark:border-slate-600">\n                                                        {icon_tag}\n                                                    </div>'

# Regex to find <Button> ... <Icon> ... <span>
# It's better to just do string replacements on the known icons

icons = [
    '<Contact size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />',
    '<Heart\n                                                        size={20}',
    '<CheckCircle size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />',
    '<BellOff size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />',
    '<Hourglass size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />',
    '<XSquare size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />',
    '<Flag size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />',
    '<UserX size={20} className="text-red-500 stroke-[1.5]" />',
    '<UserPlus size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />',
    '<MonitorUp size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />',
    '<Calendar size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />',
    '<Eraser size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />',
    '<MinusCircle size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />',
    '<LogOut size={20} className="text-slate-600 dark:text-slate-400 stroke-[1.5]" />'
]

# Wait, Heart is multi-line. Let's use a regex to wrap the icon inside the buttons.
# A button starts with <button and ends with </button>
# Inside, there is an Icon component (starts with Capital letter) and a <span>

def process_menu_block(block):
    # Find all buttons
    button_pattern = re.compile(r'(<button[^>]*>)(.*?)(</button>)', re.DOTALL)
    
    def replace_button(m):
        start = m.group(1)
        inner = m.group(2)
        end = m.group(3)
        
        # Wrap inner contents in a flex gap-3 container if not already
        if '<div className="flex items-center gap-3">' not in inner:
            # Find the icon and span
            # The icon is usually the first component <IconName ... />
            icon_match = re.search(r'<([A-Z][a-zA-Z0-9]+)\b[^>]*/>', inner)
            if icon_match:
                icon_tag = icon_match.group(0)
                span_match = re.search(r'<span[^>]*>.*?</span>', inner, re.DOTALL)
                if span_match:
                    span_tag = span_match.group(0)
                    
                    # Fix icon size and color
                    new_icon = re.sub(r'size=\{20\}', 'size={18}', icon_tag)
                    new_icon = re.sub(r'className="[^"]*"', 'className="stroke-[2]"', new_icon)
                    if 'className=' not in new_icon:
                        new_icon = new_icon.replace('/>', ' className="stroke-[2]" />')
                        
                    new_inner = f'''
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-400 shadow-sm border border-slate-100 dark:border-slate-600">
                                                        {new_icon}
                                                    </div>
                                                    {span_tag}
                                                </div>
                                            '''
                    return start + new_inner + end
        return m.group(0)
        
    processed_block = button_pattern.sub(replace_button, block)
    return processed_block

# Get the two blocks
ann_start = content.find('{isAnnouncementGroup ? (')
ann_end = content.find(') : (', ann_start)
norm_start = ann_end
norm_end = content.find('</div>\n                                    )}', norm_start)

ann_block = content[ann_start:ann_end]
norm_block = content[norm_start:norm_end]

ann_processed = process_menu_block(ann_block)
norm_processed = process_menu_block(norm_block)

# Now extract Report and Block buttons and move them to the end of the lists
def move_report_block(block):
    # Regex to find Report button
    report_pattern = re.compile(r'<button[^>]*>.*?Report.*?</button>', re.DOTALL)
    block_pattern = re.compile(r'\{!isGroup && \(\s*<button[^>]*>.*?Block.*?</button>\s*\)\}', re.DOTALL)
    
    report_matches = report_pattern.findall(block)
    block_matches = block_pattern.findall(block)
    
    new_block = report_pattern.sub('', block)
    new_block = block_pattern.sub('', new_block)
    
    # Also remove <div className="h-px bg-slate-100 dark:bg-slate-800 my-1"></div> if we want to move the divider
    div_pattern = re.compile(r'<div className="h-px bg-slate-100 dark:bg-slate-800 my-1"></div>\s*')
    new_block = div_pattern.sub('', new_block)
    
    # Append divider, Report, and Block at the end
    end_tag = '</>'
    if end_tag in new_block:
        idx = new_block.rfind(end_tag)
        append_str = '\n<div className="h-px bg-slate-100 dark:bg-slate-800 my-1"></div>\n'
        for rm in report_matches:
            append_str += rm + '\n'
        for bm in block_matches:
            append_str += bm + '\n'
        new_block = new_block[:idx] + append_str + new_block[idx:]
        
    return new_block

ann_final = move_report_block(ann_processed)
norm_final = move_report_block(norm_processed)

new_content = content[:ann_start] + ann_final + norm_final + content[norm_end:]

with open('ChatWindow.tsx', 'w', encoding='utf-8') as f:
    f.write(new_content)
