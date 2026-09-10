import re

with open('ChatWindow.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Find the normal menu block (after ") : (")
start_idx = content.find(') : (', content.find('isAnnouncementGroup ?'))
menu_start = content.find('<div className="flex flex-col gap-1">', start_idx)
menu_end = content.find('</div>\n                                    )}', menu_start)

menu_block = content[menu_start:menu_end]

# 2. Extract the Report/Block section
report_pattern = re.compile(r'<div className="bg-\[#fff8f3\][^>]*>([\s\S]*?)</div>\s*<div className="bg-slate-50[^>]*>', re.MULTILINE)
report_match = report_pattern.search(menu_block)
report_content = report_match.group(1)

# 3. Extract the Create group/Share Screen section
create_pattern = re.compile(r'<div className="bg-slate-50[^>]*>([\s\S]*?)</div>\s*$', re.MULTILINE)
create_match = create_pattern.search(menu_block)
create_content = create_match.group(1)

# 4. Extract the top section (Contact info to Close chat)
top_content = menu_block[:report_match.start()].strip()

# 5. Assemble the new menu block without wrappers, Report/Block at the end
new_menu_block = f'''{top_content}

{create_content}

{report_content}'''

# Replace the block in the original content
new_content = content[:menu_start] + new_menu_block + content[menu_end:]

with open('ChatWindow.tsx', 'w', encoding='utf-8') as f:
    f.write(new_content)
