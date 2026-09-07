import React from 'react';
import KycApplicationForm from '@fastkesh/shared/KycApplicationForm.jsx';
import { getKyc, saveKyc, submitKyc, uploadKycDoc, deleteKycDoc } from '../api';

const kycApi = {
  get: async () => await getKyc(),
  save: (data) => saveKyc(data),
  submit: () => submitKyc(),
  uploadDoc: (type, file) => uploadKycDoc(type, file),
  deleteDoc: (id) => deleteKycDoc(id),
};

export default function Verification() {
  return (
    <div>
      <div className="fk-page-header">
        <div>
          <div className="fk-page-title">Verification</div>
          <div className="fk-page-subtitle">Complete your identity verification to start collecting payments.</div>
        </div>
      </div>
      <KycApplicationForm subjectType="AGENT" api={kycApi} />
    </div>
  );
}
