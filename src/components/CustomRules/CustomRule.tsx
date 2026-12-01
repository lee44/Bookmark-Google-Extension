import { useEffect, useState } from "react";
import { Plus, Save, Trash2, X } from "lucide-react";
import Button from "../ui/Button";
import Modal from "../ui/Modal";

interface CustomRuleFormProps {
    showForm: boolean;
    setShowForm: React.Dispatch<React.SetStateAction<boolean>>;
    newRule: {
        domain: string;
        pattern: string;
        excludedPattern: string[];
        caseSensitiveExclusions?: boolean;
        regexExclusions?: boolean;
    }
    setNewRule: React.Dispatch<React.SetStateAction<{
        domain: string;
        pattern: string;
        excludedPattern: string[];
        caseSensitiveExclusions?: boolean;
        regexExclusions?: boolean;
    }>>
    handleAddRule: (draftExcludedPattern?: string) => void
    handleCancelAdd: () => void
}

const CustomRuleForm = ({ showForm, setShowForm, newRule, setNewRule, handleAddRule, handleCancelAdd }: CustomRuleFormProps) => {
    const [draftExcludedPattern, setDraftExcludedPattern] = useState('');
    const [regexError, setRegexError] = useState('');

    const saveRule = () => {
        if (newRule.regexExclusions) {
            const patterns = [...newRule.excludedPattern, draftExcludedPattern.trim()].filter(Boolean);

            try {
                patterns.forEach(pattern => new RegExp(pattern));
            } catch (error) {
                setRegexError(error instanceof Error ? error.message : 'Invalid regular expression');
                return;
            }
        }

        setRegexError('');
        handleAddRule(draftExcludedPattern);
    };

    const appendExcludedPatternField = () => {
        const trimmedDraftExcludedPattern = draftExcludedPattern.trim();

        if (!trimmedDraftExcludedPattern) {
            return;
        }

        setNewRule(prev => ({
            ...prev,
            excludedPattern: [...prev.excludedPattern, trimmedDraftExcludedPattern]
        }));
        setDraftExcludedPattern('');
    };

    useEffect(() => {
        setNewRule(prev => ({ ...prev, pattern: '{title}' }));
    }, [setNewRule]);

    useEffect(() => {
        if (!showForm) {
            setDraftExcludedPattern('');
            setRegexError('');
        }
    }, [showForm]);

    return (
        <Modal openModal={showForm} setOpenModal={setShowForm} className="bg-base-300 border-base-content/20">
            <div className="flex flex-col gap-2 text-base-content">
                <div className="flex flex-col gap-2">
                    <fieldset className="fieldset">
                        <legend className="fieldset-legend text-sm text-base-content">Domain (e.g. https://youtube.com)</legend>
                        <input id="newRuleDomain" type="text" required className="input input-bordered w-full border-base-300 bg-base-100 text-base-content placeholder:text-base-content/50 focus:border-0 focus:outline-1 focus:outline-offset-0 focus:outline-primary" placeholder="https://www.youtube.com" value={newRule.domain} onChange={(e) => setNewRule(prev => ({ ...prev, domain: e.target.value.replace('https://', '').replace('http://', '').replace(/\/$/, '') }))} />
                    </fieldset>
                </div>
                <div className="flex flex-col gap-2">
                    <fieldset className="fieldset">
                        <legend className="fieldset-legend text-sm text-base-content">Title pattern</legend>
                        <input className="input input-bordered w-full" value={newRule.pattern} placeholder="{title} — {domain}" onChange={(e) => setNewRule(prev => ({ ...prev, pattern: e.target.value }))} />
                        <div className="mt-2 flex gap-1">{['{title}', '{domain}', '{url}'].map(token => <button type="button" className="btn btn-xs" key={token} onClick={() => setNewRule(prev => ({ ...prev, pattern: `${prev.pattern}${prev.pattern ? ' ' : ''}${token}` }))}>{token}</button>)}</div>
                    </fieldset>
                </div>
                <div className="flex flex-wrap gap-4">
                    <label className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="checkbox checkbox-sm" checked={Boolean(newRule.regexExclusions)} onChange={(e) => { setRegexError(''); setNewRule(prev => ({ ...prev, regexExclusions: e.target.checked })); }} />Use regular expressions</label>
                    <label className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="checkbox checkbox-sm" checked={Boolean(newRule.caseSensitiveExclusions)} onChange={(e) => setNewRule(prev => ({ ...prev, caseSensitiveExclusions: e.target.checked }))} />Case-sensitive exclusions</label>
                </div>
                <div className="flex flex-col gap-2">
                    <fieldset className="fieldset">
                        <legend className="fieldset-legend text-sm text-base-content">Excluded Patterns</legend>
                        {
                            newRule.excludedPattern.map((pattern, index) => (
                                <div key={index} className="join">
                                    <label className="input input-bordered border-base-300 bg-base-100 text-base-content focus:outline-none focus:border-0 focus-within:outline-1 focus-within:outline-offset-0 focus-within:outline-error focus-within:border-0 validator join-item">
                                        <input className="" type="text" placeholder="Pattern" required value={pattern} onChange={(e) => setNewRule(prev => ({ ...prev, excludedPattern: prev.excludedPattern.map((i, iIndex) => iIndex === index ? e.target.value : i) }))} />
                                    </label>
                                    <button
                                        type="button"
                                        className="btn btn-error join-item btn-square"
                                        aria-label="Remove excluded pattern"
                                        onClick={() => setNewRule(prev => ({ ...prev, excludedPattern: prev.excludedPattern.filter((_, iIndex) => iIndex !== index) }))}
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            ))
                        }
                    </fieldset>
                    <div className="flex flex-col gap-2">
                        <label className="input input-bordered w-full border-base-300 bg-base-100 text-base-content focus:outline-none focus:border-0 focus-within:outline-1 focus-within:outline-offset-0 focus-within:outline-secondary focus-within:border-0 validator">
                            <input className="" type="text" placeholder={newRule.regexExclusions ? '^Prefix|Suffix$' : 'Pattern'} required onChange={(e) => { setDraftExcludedPattern(e.target.value); setRegexError(''); }} value={draftExcludedPattern} />
                        </label>
                        <button
                            type="button"
                            className="btn btn-secondary btn-sm w-fit self-start"
                            onClick={appendExcludedPatternField}
                            aria-label="Add excluded pattern"
                        >
                            <Plus size={16} />
                        </button>
                    </div>
                    {regexError && <p role="alert" className="text-sm text-error">Invalid regular expression: {regexError}</p>}
                </div>
                <div className="flex gap-1 w-full mt-4">
                    <Button onClick={saveRule} className="btn-primary grow" icon={Save}>Save Rule</Button>
                    <Button onClick={handleCancelAdd} className="btn-secondary grow" icon={X}>Cancel</Button>
                </div>
            </div>
        </Modal>
    )
}

export default CustomRuleForm
