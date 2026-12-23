import React, { useState } from 'react';
import { User, MapPin, Shield, Check, Save, CreditCard, Loader2, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useViaCep } from '../../hooks/useViaCep';
import { formatCPF, formatPhone } from '../../lib/utils';

export const AccountPage: React.FC = () => {
  const { user, updateProfile } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [cpf, setCpf] = useState(user?.cpf || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [birthDate, setBirthDate] = useState(user?.birthDate || '');
  const [optinWhatsapp, setOptinWhatsapp] = useState(user?.optinWhatsapp ?? true);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Default address fields
  const defaultAddr = user?.addresses[0] || {
    street: 'Av. Paulista',
    number: '1500',
    complement: 'Apto 42',
    neighborhood: 'Bela Vista',
    city: 'São Paulo',
    state: 'SP',
    cep: '01310-100',
  };

  const [street, setStreet] = useState(defaultAddr.street);
  const [number, setNumber] = useState(defaultAddr.number);
  const [complement, setComplement] = useState(defaultAddr.complement || '');
  const [neighborhood, setNeighborhood] = useState(defaultAddr.neighborhood);
  const [city, setCity] = useState(defaultAddr.city);
  const [state, setState] = useState(defaultAddr.state);
  const [cep, setCep] = useState(defaultAddr.cep);

  const { fetchAddressByCep, loading: cepLoading, error: cepError } = useViaCep();

  // New card form state
  const [showAddCard, setShowAddCard] = useState(false);
  const [newCardNumber, setNewCardNumber] = useState('');
  const [newCardHolder, setNewCardHolder] = useState(user?.name || '');
  const [newCardExpiry, setNewCardExpiry] = useState('');
  const [cardError, setCardError] = useState('');

  const detectCardBrand = (num: string): string => {
    const clean = num.replace(/\D/g, '');
    if (clean.startsWith('4')) return 'Visa';
    if (clean.startsWith('34') || clean.startsWith('37')) return 'Amex';
    if (clean.startsWith('6062') || clean.startsWith('50')) return 'Elo';
    if (clean.startsWith('38') || clean.startsWith('60')) return 'Hipercard';
    return 'Mastercard';
  };

  const handleAddCard = () => {
    setCardError('');
    const cleanNum = newCardNumber.replace(/\D/g, '');
    if (cleanNum.length < 13) {
      setCardError('Digite um número de cartão válido.');
      return;
    }
    if (!newCardHolder.trim()) {
      setCardError('Informe o nome impresso no cartão.');
      return;
    }
    if (!/^\d{2}\/\d{2,4}$/.test(newCardExpiry.trim())) {
      setCardError('Informe a validade no formato MM/AA.');
      return;
    }

    const existing = user?.savedPaymentMethods || [];
    const newCard = {
      id: `card-${Date.now()}`,
      type: 'credit_card' as const,
      cardBrand: detectCardBrand(cleanNum),
      cardLastFour: cleanNum.slice(-4),
      cardHolderName: newCardHolder.trim().toUpperCase(),
      expiryDate: newCardExpiry.trim(),
      isDefault: existing.length === 0,
    };

    updateProfile({
      savedPaymentMethods: [...existing, newCard],
    });
    setNewCardNumber('');
    setNewCardExpiry('');
    setShowAddCard(false);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleRemoveCard = (cardId: string) => {
    const existing = user?.savedPaymentMethods || [];
    updateProfile({
      savedPaymentMethods: existing.filter((c) => c.id !== cardId),
    });
  };

  const handleCepChange = async (value: string) => {
    setCep(value);
    const clean = value.replace(/\D/g, '');
    if (clean.length === 8) {
      const addr = await fetchAddressByCep(clean);
      if (addr) {
        setStreet(addr.street);
        setNeighborhood(addr.neighborhood);
        setCity(addr.city);
        setState(addr.state);
      }
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name,
      email,
      cpf: formatCPF(cpf),
      phone: formatPhone(phone),
      birthDate: birthDate || undefined,
      optinWhatsapp,
      addresses: [
        {
          recipientName: name,
          street,
          number,
          complement,
          neighborhood,
          city,
          state,
          cep,
          isDefault: true,
        },
      ],
    });

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-border pb-4">
        <span className="text-xs text-primary font-bold uppercase tracking-wider">Painel do Cliente</span>
        <h1 className="font-serif font-bold text-3xl text-foreground mt-1">Minha Conta</h1>
        <p className="text-xs text-muted-foreground mt-1">Gerencie seus dados pessoais, telefone, CPF e endereços salvos.</p>
      </div>

      {savedSuccess && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600" /> Perfil e endereço atualizados com sucesso!
        </div>
      )}

      <form onSubmit={handleSaveProfile} className="space-y-8">
        {/* Personal Details */}
        <div className="bg-card border border-border p-6 rounded-2xl shadow-sm space-y-4">
          <h2 className="font-serif font-bold text-lg text-foreground flex items-center gap-2 border-b border-border pb-3">
            <User className="w-5 h-5 text-primary" /> Dados Pessoais
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-foreground mb-1">Nome Completo</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-primary outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-foreground mb-1">E-mail</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-primary outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-foreground mb-1">CPF</label>
              <input
                type="text"
                value={cpf}
                onChange={(e) => setCpf(e.target.value)}
                className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-primary outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-foreground mb-1">Telefone / WhatsApp</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-primary outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-foreground mb-1">
                Data de Aniversário <span className="text-primary font-normal">(Cupom VIP no mês 🎂)</span>
              </label>
              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-primary outline-none"
              />
            </div>

            <div className="flex items-center pt-5">
              <label className="flex items-center gap-2 cursor-pointer text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={optinWhatsapp}
                  onChange={(e) => setOptinWhatsapp(e.target.checked)}
                  className="accent-primary w-4 h-4 rounded"
                />
                <span>Aceito receber novidades, rastreio e mimo de aniversário via WhatsApp</span>
              </label>
            </div>
          </div>
        </div>

        {/* Address Details */}
        <div className="bg-card border border-border p-6 rounded-2xl shadow-sm space-y-4">
          <h2 className="font-serif font-bold text-lg text-foreground flex items-center gap-2 border-b border-border pb-3">
            <MapPin className="w-5 h-5 text-primary" /> Endereço Principal de Entrega
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-foreground mb-1">CEP</label>
              <div className="relative">
                <input
                  type="text"
                  value={cep}
                  onChange={(e) => handleCepChange(e.target.value)}
                  onBlur={() => handleCepChange(cep)}
                  placeholder="00000-000"
                  maxLength={9}
                  className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-primary outline-none pr-8"
                />
                {cepLoading && (
                  <Loader2 className="w-4 h-4 text-primary animate-spin absolute right-2.5 top-3" />
                )}
              </div>
              {cepError && <span className="text-[11px] text-rose-500 mt-1 block">{cepError}</span>}
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-foreground mb-1">Rua / Logradouro</label>
              <input
                type="text"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-primary outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-foreground mb-1">Número</label>
              <input
                type="text"
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-primary outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-foreground mb-1">Complemento</label>
              <input
                type="text"
                value={complement}
                onChange={(e) => setComplement(e.target.value)}
                className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-primary outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-foreground mb-1">Bairro</label>
              <input
                type="text"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-primary outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-foreground mb-1">Cidade</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-primary outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-foreground mb-1">UF</label>
              <input
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-primary outline-none uppercase"
              />
            </div>
          </div>
        </div>

        {/* Payment Methods Details */}
        <div className="bg-card border border-border p-6 rounded-2xl shadow-sm space-y-4" id="pagamento">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="font-serif font-bold text-lg text-foreground flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary" /> Formas de Pagamento Cadastradas
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowAddCard((prev) => !prev);
                setCardError('');
              }}
              className="text-xs font-bold text-primary hover:bg-primary/10 px-3 py-1.5 rounded-xl border border-primary/30 flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showAddCard ? 'Cancelar' : 'Adicionar Cartão'}</span>
            </button>
          </div>

          {showAddCard && (
            <div className="p-4 bg-muted/30 border border-border rounded-xl space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-foreground mb-1">Número do Cartão</label>
                  <input
                    type="text"
                    placeholder="0000 0000 0000 0000"
                    maxLength={19}
                    value={newCardNumber}
                    onChange={(e) => setNewCardNumber(e.target.value)}
                    className="w-full bg-background border border-border rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-foreground mb-1">Validade (MM/AA)</label>
                  <input
                    type="text"
                    placeholder="12/29"
                    maxLength={5}
                    value={newCardExpiry}
                    onChange={(e) => setNewCardExpiry(e.target.value)}
                    className="w-full bg-background border border-border rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-primary outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-foreground mb-1">Nome Impresso no Cartão</label>
                <input
                  type="text"
                  placeholder="NOME COMO NO CARTÃO"
                  value={newCardHolder}
                  onChange={(e) => setNewCardHolder(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-3.5 py-2 text-sm uppercase focus:ring-2 focus:ring-primary outline-none"
                />
              </div>
              {cardError && <p className="text-rose-500 text-xs font-medium">{cardError}</p>}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAddCard}
                  className="bg-primary hover:bg-primary-hover text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-sm transition-colors"
                >
                  Salvar Cartão
                </button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {user?.savedPaymentMethods && user.savedPaymentMethods.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {user.savedPaymentMethods.map((pm) => (
                  <div key={pm.id} className="p-4 bg-muted/40 border border-border rounded-xl flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-[10px] uppercase shrink-0">
                        {pm.cardBrand || 'CARTÃO'}
                      </div>
                      <div>
                        <span className="font-semibold text-xs text-foreground block">
                          •••• •••• •••• {pm.cardLastFour || '4242'}
                        </span>
                        <span className="text-[10px] text-muted-foreground block">
                          Titular: {pm.cardHolderName || user.name} • Exp: {pm.expiryDate || '12/28'}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {pm.isDefault && (
                        <span className="text-[9px] bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold px-2 py-0.5 rounded-md uppercase">
                          Principal
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveCard(pm.id)}
                        className="p-1.5 text-muted-foreground hover:text-rose-500 transition-colors"
                        title="Remover cartão"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 bg-muted/30 border border-dashed border-border rounded-xl text-center text-xs text-muted-foreground">
                Nenhum cartão de crédito cadastrado ainda. Clique em <strong>Adicionar Cartão</strong> acima para cadastrar!
              </div>
            )}
          </div>
        </div>

        <button
          type="submit"
          className="bg-primary hover:bg-primary-hover text-white font-bold text-xs py-3.5 px-8 rounded-xl shadow-md transition-colors flex items-center gap-2"
        >
          <Save className="w-4 h-4" /> Salvar Alterações no Perfil
        </button>
      </form>
    </div>
  );
};
