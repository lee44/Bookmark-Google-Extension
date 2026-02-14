import { useEffect, useState } from "react";
import Button from "../ui/Button";
import Modal from "../ui/Modal";

interface CustomRuleFormProps {
    showForm: boolean;
    setShowForm: React.Dispatch<React.SetStateAction<boolean>>;
    newRule: {
        domain: string;
        pattern: string;
        excludedPattern: string[];
    }
    setNewRule: React.Dispatch<React.SetStateAction<{
        domain: string;
        pattern: string;
        excludedPattern: string[];
    }>>
    handleAddRule: () => void
    handleCancelAdd: () => void
}

const CustomRuleForm = ({ showForm, setShowForm, newRule, setNewRule, handleAddRule, handleCancelAdd }: CustomRuleFormProps) => {
    const [currentExcludedPattern, setCurrentExcludedPattern] = useState('');

    useEffect(() => {
        setNewRule(prev => ({ ...prev, pattern: '{title}' }));
    }, []);

    return (
        <Modal openModal={showForm} setOpenModal={setShowForm}>
            <div className="p-4 border border-gray-300 bg-white rounded-lg flex flex-col gap-2 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[400px] shadow-lg z-20">
                <div className="flex flex-col gap-2">
                    <fieldset className="fieldset">
                        <legend className="fieldset-legend text-sm text-black">Domain (e.g. https://youtube.com)</legend>
                        <input id="newRuleDomain" type="text" required className="input w-full focus:outline-none focus:border-1 focus-within:outline-1 focus-within:outline-offset-0" placeholder="https://www.youtube.com" value={newRule.domain} onChange={(e) => setNewRule(prev => ({ ...prev, domain: e.target.value.replace('https://', '').replace('http://', '').replace(/\/$/, '') }))} />
                    </fieldset>
                </div>
                <div className="flex flex-col gap-2">
                    <fieldset className="fieldset">
                        <legend className="fieldset-legend text-sm text-black">Content</legend>
                        <select defaultValue="{title}" className="select w-full focus:outline-none focus:border-1 focus-within:outline-1 focus-within:outline-offset-0" onChange={(e) => setNewRule(prev => ({ ...prev, pattern: e.target.value }))}>
                            <option disabled={true}>Pick Content</option>
                            <option value={'{title}'}>Title</option>
                            <option value={'{domain}'}>Domain</option>
                            <option value={'{url}'}>Url</option>
                        </select>
                    </fieldset>
                </div>
                <div className="flex flex-col gap-2">
                    <fieldset className="fieldset">
                        <legend className="fieldset-legend text-sm text-black">Excluded Patterns</legend>
                        {
                            newRule.excludedPattern.map((pattern, index) => (
                                <div key={index} className="join">
                                    <label className="input focus:outline-none focus:border-0 focus-within:outline-1 focus-within:outline-offset-0 focus-within:outline-error focus-within:border-0 validator join-item">
                                        <input className="" type="text" placeholder="Pattern" required value={pattern} onChange={(e) => setNewRule(prev => ({ ...prev, excludedPattern: prev.excludedPattern.map((i, iIndex) => iIndex === index ? e.target.value : i) }))} />
                                    </label>
                                    <button className="btn btn-error join-item" onClick={() => setNewRule(prev => ({ ...prev, excludedPattern: prev.excludedPattern.filter((_, iIndex) => iIndex !== index) }))}>Remove</button>
                                </div>
                            ))
                        }
                    </fieldset>
                    <div className="join">
                        <label className="input focus:outline-none focus:border-0 focus-within:outline-1 focus-within:outline-offset-0 focus-within:outline-secondary focus-within:border-0 validator join-item">
                            <input className="" type="text" placeholder="Pattern" required onChange={(e) => setCurrentExcludedPattern(e.target.value)} value={currentExcludedPattern} />
                        </label>
                        <button className="btn btn-secondary join-item" onClick={() => { setNewRule(prev => ({ ...prev, excludedPattern: [...prev.excludedPattern, currentExcludedPattern] })); setCurrentExcludedPattern(''); }}>Add</button>
                    </div>
                </div>
                <div className="flex gap-1 w-full mt-4">
                    <Button onClick={() => {
                        handleAddRule();
                        setCurrentExcludedPattern('');
                    }} className="btn-primary grow">Save Rule</Button>
                    <Button onClick={handleCancelAdd} className="btn-secondary grow">Cancel</Button>
                </div>
            </div>
        </Modal>
    )
}

export default CustomRuleForm