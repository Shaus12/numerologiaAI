import re

with open('src/data/pathTranslations.ts', 'r', encoding='utf-8') as f:
    content = f.read()

# Find Arabic and Hebrew sections
ar_match = re.search(r'"Arabic":\s*\{(.*?)\n  \},', content, re.DOTALL)
he_match = re.search(r'"Hebrew":\s*\{(.*?)\n  \},', content, re.DOTALL)

ar_text = ar_match.group(1) if ar_match else ''
he_text = he_match.group(1) if he_match else ''

ar_neutrals = re.findall(r'"([^"]+_neutral)":\s*"([^"]+)"', ar_text)
he_neutrals = re.findall(r'"([^"]+_neutral)":\s*"([^"]+)"', he_text)

print(f"Total Arabic neutrals: {len(ar_neutrals)}")
print(f"Total Hebrew neutrals: {len(he_neutrals)}")

print("\n--- Arabic UI Neutrals ---")
for k, v in ar_neutrals[:15]:
    print(f"{k}: {v}")

print("\n--- Hebrew UI Neutrals ---")
for k, v in he_neutrals[:15]:
    print(f"{k}: {v}")
