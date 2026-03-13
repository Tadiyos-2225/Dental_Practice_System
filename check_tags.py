import re

file_path = r'c:\Users\Admin\Desktop\Dental Practice Management\Practice_Management_frontend\app\patients\assigned\[doctorId]\page.tsx'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Count <div and </div>
# Note: This is a simple counter, doesn't account for comments or strings, 
# but in a mostly JSX file it should give a good hint.
opens = len(re.findall(r'<div\b', content))
closes = len(re.findall(r'</div>', content))

print(f"Total <div: {opens}")
print(f"Total </div>: {closes}")
print(f"Difference: {opens - closes}")

# Count { and }
braces_open = content.count('{')
braces_close = content.count('}')
print(f"Total {{: {braces_open}")
print(f"Total }}: {braces_close}")
print(f"Difference: {braces_open - braces_close}")

# Count ( and )
parens_open = content.count('(')
parens_close = content.count(')')
print(f"Total (: {parens_open}")
print(f"Total ): {parens_close}")
print(f"Difference: {parens_open - parens_close}")
