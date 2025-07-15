import { useState } from 'react';
import axios from 'axios';
import 'react-phone-input-2/lib/style.css'; // Import the styling for the phone input
import PhoneInput from 'react-phone-input-2';

function AdminWithdraw() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [password, setPassword] = useState('');
    const [mobileMoneyNumber, setMobileMoneyNumber] = useState('');
    const [amount, setamount] = useState('');
    const [formError, setFormError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const openModal = () => setIsModalOpen(true);
    const closeModal = () => {
        setIsModalOpen(false);
        setFormError(null);
        setPassword('');
        setMobileMoneyNumber('');
        setamount('');
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormError(null);

        if (!password || !mobileMoneyNumber || !amount || parseFloat(amount) <= 0) {
            setFormError('Please enter a valid password, mobile money number and amount.');
            return;
        }

        const withdrawData = {
            password,
            mobileMoneyNumber,
            amount,
        };

        try {
            setIsLoading(true);
            const response = await axios.post('https://zillioncapital.app/server/admin_withdraw.php', withdrawData);

            if (response.data.status === 'success') {
                alert('Withdraw Successful!');
                closeModal();
                window.location.reload();
            } else {
                setFormError(response.data.message || 'Failed to make the withdraw. Please try again.');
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
                <span>Admin Withdraw</span>
            </a>

            {isModalOpen && (
                <div className="modal-backdrop">
                    <div className="modal-content" style={{ textAlign: 'left' }}>
                        <span className="close-modal" onClick={closeModal}>X</span>
                        <h2 style={{ textAlign: 'left' }}>Make a Withdraw for admin</h2>
                        <br></br>
                        <form onSubmit={handleSubmit} style={{ textAlign: 'left' }}>
                            <div className="form-group">
                                <label htmlFor="password" style={{ textAlign: 'left', display: 'block' }}>Password</label>
                                <input
                                    type="password"
                                    id="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter password"
                                    required
                                    style={{ textAlign: 'left' }}
                                />
                            </div>
                            <div className="form-group">
                                <label htmlFor="mobileMoneyNumber" style={{ textAlign: 'left', display: 'block' }}>Mobile Money Number</label>
                                <PhoneInput
                                    country={'ug'}
                                    value={mobileMoneyNumber}
                                    onChange={(value) => setMobileMoneyNumber(value)}
                                    placeholder="Enter mobile money number"
                                    enableAreaCodes={true}
                                    enableTerritories={true}
                                    disableDropdown={false}
                                    autoFormat={true}
                                    inputProps={{
                                        name: 'mobileMoneyNumber',
                                        required: true,
                                        autoFocus: true,
                                        style: { textAlign: 'left' }
                                    }}
                                />
                            </div>
                            <div className="form-group">
                                <label htmlFor="amount" style={{ textAlign: 'left', display: 'block' }}>amount </label>
                                <input
                                    type="number"
                                    id="amount"
                                    value={amount}
                                    onChange={(e) => setamount(e.target.value)}
                                    placeholder="Enter amount "
                                    required
                                    style={{ textAlign: 'left' }}
                                />
                            </div>
                            {formError && <p className="error" style={{ textAlign: 'left' }}>{formError}</p>}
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

export default AdminWithdraw;
