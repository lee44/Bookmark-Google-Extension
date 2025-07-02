import React, { useState } from 'react';
import type { CustomRule } from '../../types/types';

interface CustomRulesSectionProps {
    rules: CustomRule[];
    onAddRule: (rule: CustomRule) => void;
    onUpdateRule: (index: number, updates: Partial<CustomRule>) => void;
    onDeleteRule: (index: number) => void;
}

const CustomRulesSection: React.FC<CustomRulesSectionProps> = ({
    rules,
    onAddRule,
    onUpdateRule,
    onDeleteRule
}) => {
    const [showAddForm, setShowAddForm] = useState(false);
    const [newRule, setNewRule] = useState({ domain: '', pattern: '' });

    const handleAddRule = () => {
        if (!newRule.domain.trim() || !newRule.pattern.trim()) {
            return;
        }

        // Check if domain already exists
        if (rules.some(rule => rule.domain === newRule.domain.trim())) {
            return;
        }

        onAddRule({
            domain: newRule.domain.trim(),
            pattern: newRule.pattern.trim(),
            enabled: true
        });

        setNewRule({ domain: '', pattern: '' });
        setShowAddForm(false);
    };

    const handleCancelAdd = () => {
        setNewRule({ domain: '', pattern: '' });
        setShowAddForm(false);
    };

    return (
        <div className="w-full h-full grow-1 overflow-y-auto">
            <div className="section-title">Custom Rules</div>

            {showAddForm && (
                <div className="add-rule-form">
                    <div className="form-group">
                        <label htmlFor="newRuleDomain">Domain (e.g. https://youtube.com):</label>
                        <input
                            type="text"
                            id="newRuleDomain"
                            value={newRule.domain}
                            onChange={(e) => setNewRule(prev => ({ ...prev, domain: e.target.value.replace('https://', '').replace('http://', '') }))}
                            placeholder="youtube.com"
                        />
                    </div>
                    <div className="form-group">
                        <label htmlFor="newRulePattern">Rename Pattern:</label>
                        <input
                            type="text"
                            id="newRulePattern"
                            value={newRule.pattern}
                            onChange={(e) => setNewRule(prev => ({ ...prev, pattern: e.target.value }))}
                            placeholder="[YouTube] {title}"
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <button onClick={handleAddRule} className="btn-primary">
                            Save Rule
                        </button>
                        <button onClick={handleCancelAdd} className="btn-secondary">
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            <div className="custom-rules">
                {rules.map((rule, index) => (
                    <div key={index} className="rule-item">
                        <div className="rule-header">
                            <div className="rule-domain">{rule.domain}</div>
                            <button
                                className="btn-small btn-danger"
                                onClick={() => onDeleteRule(index)}
                            >
                                Delete
                            </button>
                        </div>
                        <div className="help-text">Pattern: {rule.pattern}</div>
                        <div className="checkbox-group">
                            <input
                                type="checkbox"
                                id={`rule-${index}`}
                                checked={rule.enabled}
                                onChange={(e) => onUpdateRule(index, { enabled: e.target.checked })}
                            />
                            <label htmlFor={`rule-${index}`}>Enabled</label>
                        </div>
                    </div>
                ))}
            </div>

            {!showAddForm && (
                <button
                    className="btn-secondary"
                    onClick={() => setShowAddForm(true)}
                >
                    Add Custom Rule
                </button>
            )}
        </div>
    );
};

export default CustomRulesSection;