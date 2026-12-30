import { useState } from 'react';
import { Plus, X } from 'lucide-react';

export default function SkillTagInput({ value = [], onChange, placeholder = 'Type a skill (e.g. React) and press Enter' }) {
  const [input, setInput] = useState('');

  const addSkills = (raw) => {
    const incoming = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (incoming.length === 0) return;

    const existingLower = new Set(value.map((s) => s.toLowerCase()));
    const merged = [...value];
    for (const skill of incoming) {
      if (!existingLower.has(skill.toLowerCase())) {
        merged.push(skill);
        existingLower.add(skill.toLowerCase());
      }
    }
    onChange(merged);
    setInput('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addSkills(input);
    }
  };

  const removeSkill = (skillToRemove) => {
    onChange(value.filter((s) => s !== skillToRemove));
  };

  return (
    <div className="stack-sm">
      <div className="skill-input-row">
        <input
          type="text"
          className="input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
        />
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => addSkills(input)}
          disabled={!input.trim()}
        >
          <Plus size={16} /> Add
        </button>
      </div>
      {value.length > 0 && (
        <div className="tag-list">
          {value.map((skill) => (
            <span key={skill} className="tag tag-accent">
              {skill}
              <button
                type="button"
                className="tag-remove"
                onClick={() => removeSkill(skill)}
                aria-label={`Remove ${skill}`}
              >
                <X size={13} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
