import { useState } from 'react';
import axios from 'axios';
import 'react-phone-input-2/lib/style.css'; // Import the styling for the phone input
import PhoneInput from 'react-phone-input-2';

function AddWithdraw() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [phone, setPhone] = useState('');
    const [amount, setAmount] = useState('');
    const [formError, setFormError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const openModal = () => setIsModalOpen(true);
    const closeModal = () => {
        setIsModalOpen(false);
        setFormError(null);
        setPhone('');
        setAmount('');
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormError(null);

        if (!phone || !amount || parseFloat(amount) <= 0) {
            setFormError('Please enter a valid phone number and amount.');
            return;
        }

        const depositData = {
            phone,
            amount,
        };

        try {
            setIsLoading(true);
            const response = await axios.post('https://zillioncapital.app/server/addWithdraw.php', depositData);

            if (response.data.status === 'success') {
                alert('Withdraw Successful!');
                closeModal();
                window.location.reload();
            } else {
                setFormError(response.data.message || 'Failed to make the deposit. Please try again.');
            }
        } catch (error) {
            setFormError('An error occurred. Please try again.');
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            <a href="#" onClick={openModal} className="btn d-inline-flex btn-sm btn-primary border-base mx-1">
                <span className="pe-2">
                    <i className="bi bi-plus"></i>
                </span>
                <span>Withdraw</span>
            </a>

            {isModalOpen && (
                <div className="modal-backdrop">
                    <div className="modal-content">
                        <span className="close-modal" onClick={closeModal}>X</span>
                        <h2>Make a Withdraw</h2>
                        <br></br>
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label htmlFor="phone">Enter user phone number</label>
                                <PhoneInput
                                    country={'ug'}
                                    value={phone}
                                    onChange={(value) => setPhone(value)}
                                    placeholder="Enter phone number"
                                    enableAreaCodes={true}
                                    enableTerritories={true}
                                    disableDropdown={false}
                                    autoFormat={true}
                                    inputProps={{
                                        name: 'phone',
                                        required: true,
                                        autoFocus: true,
                                    }}
                                />
                            </div>
                            <div className="form-group">

                                <input
                                    type="number"
                                    id="amount"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    placeholder="Enter amount"
                                    required
                                />
                            </div>
                            {formError && <p className="error">{formError}</p>}
                            <div className="form-group">
                                <button type="submit" className="btn btn-primary" disabled={isLoading}>
                                    {isLoading ? 'Processing...' : 'Submit'}
                                </button>

                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}

export default AddWithdraw;
