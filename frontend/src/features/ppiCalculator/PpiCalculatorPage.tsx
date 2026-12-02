import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, InputNumber, Segmented } from 'antd';
import { CopyOutlined, ReloadOutlined } from '@ant-design/icons';
import { PageHeading } from '@/shared/ui/PageHeading';
import { SectionCard } from '@/shared/ui/SectionCard';
import {
  INCH_TO_CM,
  calcDiagonalInches,
  calcPpi,
  calcResolution,
  formatRatio,
  megapixels,
  type Resolution,
} from './ppiMath';
import './PpiCalculatorPage.css';

type Mode = 'ppi' | 'resolution' | 'size';

interface Inputs {
  resW: number | null;
  resH: number | null;
  diagonal: number | null;
  ppi: number | null;
  ratioW: number | null;
  ratioH: number | null;
}

const DEFAULT_INPUTS: Inputs = {
  resW: 3840,
  resH: 2160,
  diagonal: 27,
  ppi: 160,
  ratioW: 16,
  ratioH: 9,
};

const EMPTY_INPUTS: Inputs = {
  resW: null,
  resH: null,
  diagonal: null,
  ppi: null,
  ratioW: null,
  ratioH: null,
};

interface CalcResult {
  resolution: Resolution;
  ratioW: number;
  ratioH: number;
  ppi: number;
  diagonalInches: number;
}

const DIMENSION_SEPARATOR = '\u00d7';

function isPositive(value: number | null): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function round(value: number, digits = 2): string {
  return value.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
}

function formatDims(width: number, height: number): string {
  return `${width} ${DIMENSION_SEPARATOR} ${height}`;
}

function compute(mode: Mode, inputs: Inputs): CalcResult | null {
  const { resW, resH, diagonal, ppi, ratioW, ratioH } = inputs;
  if (mode === 'ppi') {
    if (!isPositive(resW) || !isPositive(resH) || !isPositive(diagonal)) return null;
    const resolution = { width: Math.round(resW), height: Math.round(resH) };
    return {
      resolution,
      ratioW: resolution.width,
      ratioH: resolution.height,
      ppi: calcPpi(resolution, diagonal),
      diagonalInches: diagonal,
    };
  }
  if (mode === 'resolution') {
    if (!isPositive(ppi) || !isPositive(ratioW) || !isPositive(ratioH) || !isPositive(diagonal)) {
      return null;
    }
    const resolution = calcResolution(ppi, ratioW, ratioH, diagonal);
    return {
      resolution,
      ratioW,
      ratioH,
      ppi,
      diagonalInches: diagonal,
    };
  }
  if (!isPositive(ppi) || !isPositive(resW) || !isPositive(resH)) return null;
  const resolution = { width: Math.round(resW), height: Math.round(resH) };
  return {
    resolution,
    ratioW: resolution.width,
    ratioH: resolution.height,
    ppi,
    diagonalInches: calcDiagonalInches(ppi, resolution),
  };
}

export function PpiCalculatorPage() {
  const { t } = useTranslation('ppiCalculator');
  const [mode, setMode] = useState<Mode>('ppi');
  const [inputs, setInputs] = useState<Inputs>(DEFAULT_INPUTS);
  const [copied, setCopied] = useState(false);

  const result = useMemo(() => compute(mode, inputs), [mode, inputs]);
  const isPpi = mode === 'ppi';
  const isResolution = mode === 'resolution';
  const isSize = mode === 'size';

  const patch = (key: keyof Inputs, value: number | null) =>
    setInputs((prev) => ({ ...prev, [key]: value }));

  const primary = (() => {
    if (!result) return null;
    if (isPpi) {
      return { label: t('result.primary.ppi'), value: round(result.ppi), unit: t('result.ppiUnit') };
    }
    if (isResolution) {
      return {
        label: t('result.primary.resolution'),
        value: formatDims(result.resolution.width, result.resolution.height),
        unit: t('fields.pixel'),
      };
    }
    return { label: t('result.primary.size'), value: round(result.diagonalInches), unit: t('result.inch') };
  })();

  const copyText = () => {
    if (!result) return;
    const ratio = formatRatio(result.ratioW, result.ratioH);
    const lines = [
      `${t('result.ppi')}: ${round(result.ppi)}`,
      `${t('result.resolution')}: ${formatDims(result.resolution.width, result.resolution.height)}`,
      `${t('result.diagonal')}: ${round(result.diagonalInches)} ${t('result.inch')} (${round(result.diagonalInches * INCH_TO_CM)} ${t('result.cm')})`,
      `${t('result.aspectRatio')}: ${ratio}`,
    ];
    void navigator.clipboard?.writeText(lines.join('\n')).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    });
  };

  const resolutionFields = (
    <div className="ppi-inline-fields">
      <div className="ppi-field">
        <span className="ppi-field-label">{t('fields.width')}</span>
        <InputNumber
          className="ppi-input"
          min={0}
          precision={0}
          value={inputs.resW}
          onChange={(value) => patch('resW', value)}
          addonAfter={t('fields.pixel')}
          aria-label={t('fields.width')}
        />
      </div>
      <span className="ppi-sep ppi-sep--times" aria-hidden="true" />
      <div className="ppi-field">
        <span className="ppi-field-label">{t('fields.height')}</span>
        <InputNumber
          className="ppi-input"
          min={0}
          precision={0}
          value={inputs.resH}
          onChange={(value) => patch('resH', value)}
          addonAfter={t('fields.pixel')}
          aria-label={t('fields.height')}
        />
      </div>
    </div>
  );

  return (
    <section className="ppi-page" aria-label={t('title')}>
      <PageHeading title={t('title')} description={t('description')} />

      <div className="ppi-layout">
        <SectionCard className="ppi-form-card" title={t('modeLabel')}>
          <Segmented<Mode>
            block
            value={mode}
            onChange={(value) => setMode(value)}
            options={[
              { label: <span title={t('modes.ppi')}>{t('modes.ppiShort')}</span>, value: 'ppi' },
              { label: <span title={t('modes.resolution')}>{t('modes.resolutionShort')}</span>, value: 'resolution' },
              { label: <span title={t('modes.size')}>{t('modes.sizeShort')}</span>, value: 'size' },
            ]}
          />

          <div className="ppi-fields">
            {isPpi && (
              <div className="ppi-field-block">
                <span className="ppi-field-label">{t('fields.resolution')}</span>
                {resolutionFields}
              </div>
            )}

            {isPpi && (
              <div className="ppi-field-block">
                <span className="ppi-field-label">{t('fields.diagonal')}</span>
                <InputNumber
                  className="ppi-input ppi-input--full"
                  min={0}
                  precision={2}
                  value={inputs.diagonal}
                  onChange={(value) => patch('diagonal', value)}
                  addonAfter={t('fields.inch')}
                  aria-label={t('fields.diagonal')}
                />
                <span className="ppi-field-hint">{t('fields.diagonalHint')}</span>
              </div>
            )}

            {isResolution && (
              <>
                <div className="ppi-field-block">
                  <span className="ppi-field-label">{t('fields.ppi')}</span>
                  <InputNumber
                    className="ppi-input ppi-input--full"
                    min={0}
                    precision={2}
                    value={inputs.ppi}
                    onChange={(value) => patch('ppi', value)}
                    aria-label={t('fields.ppi')}
                  />
                  <span className="ppi-field-hint">{t('fields.ppiHint')}</span>
                </div>
                <div className="ppi-field-block">
                  <span className="ppi-field-label">{t('fields.aspectRatio')}</span>
                  <div className="ppi-inline-fields">
                    <InputNumber
                      className="ppi-input"
                      min={0}
                      precision={0}
                      value={inputs.ratioW}
                      onChange={(value) => patch('ratioW', value)}
                      aria-label={t('fields.ratioWidth')}
                    />
                    <span className="ppi-sep ppi-sep--ratio" aria-hidden="true" />
                    <InputNumber
                      className="ppi-input"
                      min={0}
                      precision={0}
                      value={inputs.ratioH}
                      onChange={(value) => patch('ratioH', value)}
                      aria-label={t('fields.ratioHeight')}
                    />
                  </div>
                </div>
                <div className="ppi-field-block">
                  <span className="ppi-field-label">{t('fields.diagonal')}</span>
                  <InputNumber
                    className="ppi-input ppi-input--full"
                    min={0}
                    precision={2}
                    value={inputs.diagonal}
                    onChange={(value) => patch('diagonal', value)}
                    addonAfter={t('fields.inch')}
                    aria-label={t('fields.diagonal')}
                  />
                </div>
              </>
            )}

            {isSize && (
              <>
                <div className="ppi-field-block">
                  <span className="ppi-field-label">{t('fields.ppi')}</span>
                  <InputNumber
                    className="ppi-input ppi-input--full"
                    min={0}
                    precision={2}
                    value={inputs.ppi}
                    onChange={(value) => patch('ppi', value)}
                    aria-label={t('fields.ppi')}
                  />
                  <span className="ppi-field-hint">{t('fields.ppiHint')}</span>
                </div>
                <div className="ppi-field-block">
                  <span className="ppi-field-label">{t('fields.resolution')}</span>
                  {resolutionFields}
                </div>
              </>
            )}
          </div>

          <div className="ppi-form-foot">
            <span className="ppi-formula">{t(`formula.${mode}`)}</span>
            <Button icon={<ReloadOutlined />} onClick={() => setInputs(EMPTY_INPUTS)}>
              {t('actions.clear')}
            </Button>
          </div>
        </SectionCard>

        <SectionCard
          className="ppi-result-card"
          title={t('result.title')}
          extra={
            <Button
              type="text"
              size="small"
              icon={<CopyOutlined />}
              disabled={!result}
              onClick={copyText}
            >
              {copied ? t('actions.copied') : t('actions.copy')}
            </Button>
          }
        >
          {!result ? (
            <div className="ppi-empty" role="status">
              <span className="ppi-empty-mark" aria-hidden="true" />
              <p>{t('result.empty')}</p>
            </div>
          ) : (
            <>
              <div className="ppi-hero">
                <span className="ppi-hero-label">{primary?.label}</span>
                <span className="ppi-hero-value">
                  {primary?.value}
                  <span className="ppi-hero-unit">{primary?.unit}</span>
                </span>
                <p className="ppi-hero-formula">{t('formula.inchToCm')}</p>
              </div>

              <div className="ppi-result-grid">
                <div className="ppi-result-item">
                  <span className="ppi-result-label">{t('result.ppi')}</span>
                  <strong className="ppi-result-value">{round(result.ppi)}</strong>
                </div>
                <div className="ppi-result-item">
                  <span className="ppi-result-label">{t('result.resolution')}</span>
                  <strong className="ppi-result-value">
                    {formatDims(result.resolution.width, result.resolution.height)}
                  </strong>
                </div>
                <div className="ppi-result-item">
                  <span className="ppi-result-label">{t('result.diagonal')}</span>
                  <strong className="ppi-result-value">
                    {round(result.diagonalInches)} {t('result.inch')}
                    <em className="ppi-result-sub">{round(result.diagonalInches * INCH_TO_CM)} {t('result.cm')}</em>
                  </strong>
                </div>
                <div className="ppi-result-item">
                  <span className="ppi-result-label">{t('result.aspectRatio')}</span>
                  <strong className="ppi-result-value">{formatRatio(result.ratioW, result.ratioH)}</strong>
                </div>
                <div className="ppi-result-item">
                  <span className="ppi-result-label">{t('result.aspectDecimal')}</span>
                  <strong className="ppi-result-value">{round(result.ratioW / result.ratioH, 3)}</strong>
                </div>
                <div className="ppi-result-item">
                  <span className="ppi-result-label">{t('result.megapixels')}</span>
                  <strong className="ppi-result-value">{round(megapixels(result.resolution))}</strong>
                </div>
              </div>

              <div className="ppi-preview">
                <div className="ppi-preview-head">
                  <span className="ppi-preview-title">{t('preview.title')}</span>
                  <span className="ppi-preview-caption">{t('preview.caption')}</span>
                </div>
                <div className="ppi-preview-stage">
                  <div
                    className="ppi-preview-screen"
                    style={{ aspectRatio: `${result.ratioW} / ${result.ratioH}` }}
                    aria-hidden="true"
                  >
                    <span className="ppi-preview-ratio">{formatRatio(result.ratioW, result.ratioH)}</span>
                  </div>
                </div>
                <div className="ppi-preview-dims">
                  <span className="ppi-preview-dim">
                    <span className="ppi-preview-dim-label">{t('result.screenWidth')}</span>
                    <span>{round((result.diagonalInches * INCH_TO_CM) * result.ratioW / Math.hypot(result.ratioW, result.ratioH))} {t('result.cm')}</span>
                  </span>
                  <span className="ppi-preview-dim">
                    <span className="ppi-preview-dim-label">{t('result.screenHeight')}</span>
                    <span>{round((result.diagonalInches * INCH_TO_CM) * result.ratioH / Math.hypot(result.ratioW, result.ratioH))} {t('result.cm')}</span>
                  </span>
                </div>
              </div>
            </>
          )}
        </SectionCard>
      </div>
    </section>
  );
}
