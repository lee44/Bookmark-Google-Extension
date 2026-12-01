import React, { useEffect, useState } from 'react';
import { CheckCheck, ListMinus, Plus, Trash2 } from 'lucide-react';
import type { CustomRule } from '../../types/types';
import Button from '../ui/Button';
import CustomRuleForm from './CustomRule';
import CustomRuleCard from './CustomRuleCard';

interface CustomRulesSectionProps {
    rules: CustomRule[];
    onAddRule: (rule: CustomRule) => void;
    onUpdateRule: (index: number | number[], updates: Partial<CustomRule>) => void;
    onDeleteRule: (index: number | number[]) => void;
    onReorderRules: (from: number, to: number) => void;
}

const CustomRulesSection: React.FC<CustomRulesSectionProps> = ({
    rules,
    onAddRule,
    onUpdateRule,
    onDeleteRule,
    onReorderRules
}) => {
    const [showAddForm, setShowAddForm] = useState(false);
    const [newRule, setNewRule] = useState<{ domain: string; pattern: string; excludedPattern: string[]; caseSensitiveExclusions?: boolean; regexExclusions?: boolean }>({ domain: '', pattern: '', excludedPattern: [] });
    const [draggedRule, setDraggedRule] = useState<number | null>(null);
    const [selectedRuleIndices, setSelectedRuleIndices] = useState<number[]>([]);
    const selectedRuleCount = selectedRuleIndices.length;

    useEffect(() => {
        setSelectedRuleIndices(prev => prev.filter(index => index < rules.length));
    }, [rules.length]);

    const handleAddRule = (draftExcludedPattern?: string) => {
        const trimmedDraftExcludedPattern = draftExcludedPattern?.trim();
        const excludedPattern = [
            ...newRule.excludedPattern,
            ...(trimmedDraftExcludedPattern ? [trimmedDraftExcludedPattern] : [])
        ].map(pattern => pattern.trim()).filter(Boolean);

        if (!newRule.domain.trim() || !newRule.pattern.trim()) {
            return;
        }

        // Check if domain already exists
        const index = rules.findIndex(rule => rule.domain === newRule.domain.trim());

        if (index !== -1) {
            onUpdateRule(index, { domain: newRule.domain.trim(), pattern: newRule.pattern.trim(), excludedPattern, caseSensitiveExclusions: newRule.caseSensitiveExclusions, regexExclusions: newRule.regexExclusions });
            setShowAddForm(false);
            setNewRule({ domain: '', pattern: '{title}', excludedPattern: [] });
            return;
        }

        onAddRule({
            domain: newRule.domain.trim(),
            pattern: newRule.pattern.trim() || '{title}',
            excludedPattern,
            enabled: true
            , caseSensitiveExclusions: newRule.caseSensitiveExclusions,
            regexExclusions: newRule.regexExclusions
        });

        setNewRule({ domain: '', pattern: '{title}', excludedPattern: [] });
        setShowAddForm(false);
    };

    const handleCancelAdd = () => {
        setNewRule({ domain: '', pattern: '{title}', excludedPattern: [] });
        setShowAddForm(false);
    };

    const handleEditRule = (index: number) => {
        const ruleToEdit = rules[index];

        setNewRule({
            domain: ruleToEdit.domain,
            pattern: ruleToEdit.pattern,
            excludedPattern: ruleToEdit.excludedPattern
            , caseSensitiveExclusions: ruleToEdit.caseSensitiveExclusions,
            regexExclusions: ruleToEdit.regexExclusions
        });

        setShowAddForm(true);
    };

    const handleDeleteSelected = () => {
        onDeleteRule(selectedRuleIndices);
        setSelectedRuleIndices([]);
    };

    const handleSelectAll = () => {
        setSelectedRuleIndices(rules.map((_, index) => index));
    };

    const handleDeSelectAll = () => {
        setSelectedRuleIndices([]);
    };

    const handleSelectRule = (index: number) => {
        setSelectedRuleIndices(prev =>
            prev.includes(index)
                ? prev.filter(selectedIndex => selectedIndex !== index)
                : [...prev, index]
        );
    };

    return (
        <div className='w-full flex flex-col grow gap-2'>
            <div className="w-full flex items-center justify-between">
                <h2 className="grow">Custom Rules</h2>
                <div className="flex items-center gap-2">
                    {selectedRuleCount > 0 && (
                        <>
                            <Button
                                className="btn-primary"
                                icon={CheckCheck}
                                onClick={() => handleSelectAll()}
                            >Select All
                            </Button>
                            <Button
                                className="btn-secondary"
                                icon={ListMinus}
                                onClick={() => handleDeSelectAll()}
                            >Deselect All
                            </Button>
                            <Button
                                className="btn-accent"
                                icon={Trash2}
                                onClick={() => handleDeleteSelected()}
                            >Delete Selected
                            </Button>
                        </>
                    )}
                    <Button
                        className="btn-neutral"
                        icon={Plus}
                        onClick={() => setShowAddForm(true)}
                    >Add Custom Rule
                    </Button>
                </div>

            </div>
            <div className="grid h-[600px] w-full grid-cols-1 gap-4 overflow-y-auto pr-2 sm:grid-cols-2 2xl:grid-cols-3">
                {rules.length > 0 &&
                    rules.map((rule, index) => (
                        <div key={`${rule.domain}-${index}`} draggable onDragStart={() => setDraggedRule(index)} onDragOver={(event) => event.preventDefault()} onDrop={() => { if (draggedRule !== null && draggedRule !== index) onReorderRules(draggedRule, index); setDraggedRule(null) }} className="cursor-grab active:cursor-grabbing"><CustomRuleCard
                            rule={rule}
                            index={index}
                            isSelected={selectedRuleIndices.includes(index)}
                            onSelectRule={handleSelectRule}
                            onUpdateRule={onUpdateRule}
                            onDeleteRule={onDeleteRule}
                            handleEditRule={handleEditRule}
                        /></div>
                    ))

                }
                <CustomRuleForm
                    showForm={showAddForm}
                    setShowForm={setShowAddForm}
                    newRule={newRule}
                    setNewRule={setNewRule}
                    handleAddRule={handleAddRule}
                    handleCancelAdd={handleCancelAdd}
                />
            </div>
        </div>
    );
};

export default CustomRulesSection;
