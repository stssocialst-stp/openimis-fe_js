import { useState, useEffect, useRef } from "react";
import { injectIntl } from "react-intl";
import { connect } from "react-redux";
import { withTheme, withStyles } from "@material-ui/core/styles";
import {
  Paper, Typography, Grid, TextField, Button, MenuItem, Divider,
  Checkbox, FormControlLabel, FormGroup, Select, InputLabel, FormControl, IconButton, Tooltip,
} from "@material-ui/core";
import ChevronLeftIcon from "@material-ui/icons/ChevronLeft";
import SaveIcon from "@material-ui/icons/Save";
import AddIcon from "@material-ui/icons/Add";
import { Autocomplete, formatMessage, withModulesManager, Helmet, baseApiUrl, apiHeaders, PublishedComponent, useToast } from "@stssocialst-stp/fe-core";
import {
  PRL_ROUTE_EDUCATIONAL_MODULE,
  PRL_ROUTE_ALUNO_FORM,
  RIGHT_ALUNO_MANAGE,
  RIGHT_ATTENDANCE_MANAGE,
  RIGHT_PRL_VIEW,
} from "../constants";
import { escolaridadeList, sexoList } from "../../helpers/constants";

const styles = (theme) => ({
  page: theme.page,
  paper: { ...theme.paper.paper, margin: theme.spacing(2), padding: theme.spacing(2) },
  sectionTitle: {
    marginBottom: theme.spacing(2),
    color: theme.palette.primary.main,
    fontWeight: "bold",
  },
  buttonContainer: {
    display: "flex",
    justifyContent: "flex-end",
    marginTop: theme.spacing(2),
    gap: theme.spacing(1),
    padding: theme.spacing(0, 1, 2, 1),
  },
  headerTitle: {
    marginLeft: theme.spacing(1),
    fontWeight: 500,
  },
  formSection: {
    marginTop: theme.spacing(2),
    marginBottom: theme.spacing(2),
    padding: theme.spacing(2),
    background: '#f8f8f8',
    borderRadius: 8,
  },
  divider: {
    margin: theme.spacing(2, 0),
  },
  autoFilledField: {
    backgroundColor: '#e8f5e9',
    borderRadius: 4,
  },
});

/** Decode a Relay global ID (base64 "Type:pk") into the raw numeric PK string. */
const decodeId = (globalId) => {
  if (!globalId) return null;
  try {
    const decoded = atob(globalId);
    const parts = decoded.split(':');
    return parts.length === 2 ? parts[1] : globalId;
  } catch {
    return globalId; // already a plain id
  }
};

function EducationalModuleFormPage(props) {
  const { showSuccess, showError } = useToast();
  const { classes, intl, history, location, rights } = props;
  const [loading, setLoading] = useState(false);

  // --- Aluno list state ---
  const [alunosAPI, setAlunosAPI] = useState([]);
  const [selectedAluno, setSelectedAluno] = useState(null);
  const searchTimeoutRef = useRef(null);

  const [formData, setFormData] = useState({
    alunoId: "",
    // Identification (auto-filled from Aluno when selected)
    idMembro: "",
    nome: "",
    nomeEncarregado: "",
    escola: "",
    escolaridade_actual: "",
    dataNascimento: "",
    ID_da_crianca: "",
    sexo: "",
    dadosEscolaresCorrectos: true,
    escolaActual: "",
    classe: "",
    idade: "",
    informacoesLocalizacao: {
      nomeDaRegiao: "",
      distritoId: "",
      Localidade: "",
      nomeEscola: "",
      pontoReferencia: "",
      meioResidencia: "",
    },
    classeQueFrequenta: "",
    disciplinasBasicas: [],
    disciplinasAvancadas: [],
    observacoes: "",
    ano: new Date().getFullYear(),
  });

  const [districts, setDistricts] = useState([]);
  const [escolasAPI, setEscolasAPI] = useState([]);
  const [classesAPI, setClassesAPI] = useState([]);
  const [disciplinasBasicasAPI, setDisciplinasBasicasAPI] = useState([]);
  const [disciplinasAvancadasAPI, setDisciplinasAvancadasAPI] = useState([]);

  const queryParams = new URLSearchParams(location.search);
  const groupId = queryParams.get('id');
  const canManageAttendance = rights.includes(RIGHT_ATTENDANCE_MANAGE)
    || rights.includes(RIGHT_ALUNO_MANAGE);
  const canViewAttendance = rights.includes(RIGHT_PRL_VIEW) || canManageAttendance;
  const isEdit = !!groupId && !!queryParams.get('edit') && canManageAttendance;
  const isView = !!groupId && !isEdit;
  const canManageAluno = rights.includes(RIGHT_ALUNO_MANAGE);
  const canOpenForm = canViewAttendance && (isView || canManageAttendance);

  // --- Helper: CSRF + gqlFetch ---
  const getCookie = (name) => {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
      const cookies = document.cookie.split(';');
      for (let i = 0; i < cookies.length; i++) {
        const cookie = cookies[i].trim();
        if (cookie.substring(0, name.length + 1) === (name + '=')) {
          cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
          break;
        }
      }
    }
    return cookieValue;
  };

  const gqlFetch = async (query, variables = {}) => {
    const response = await fetch(`${baseApiUrl}/graphql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': getCookie('csrftoken'),
        ...apiHeaders(),
      },
      body: JSON.stringify({ query, variables }),
    });
    return response.json();
  };

  // --- GraphQL queries ---
  const alunosListQuery = `query ListAlunos($first: Int, $search: String) {
    alunos(first: $first, search: $search) {
      edges {
        node {
          id
          firstName
          lastName
          dob
          sexo
          idDaCrianca
          idMembroCrianca
          nomeEncarregado
          distrito { id name }
          localidade { id name }
          pontoReferencia
          meioResidencia
          escola { id nome }
          escolaridadeActual
          classe { id nome }
          classeQueFrequenta { id nome }
          dadosEscolaresCorrectos
        }
      }
    }
  }`;

  const viewQuery = `query moduloEducacional($id: ID!) {
    moduloEducacional(id: $id) {
      id
      uuid
      aluno {
        id
        firstName
        lastName
        dob
        sexo
        idDaCrianca
        idMembroCrianca
        nomeEncarregado
        distrito { id name }
        localidade { id name }
        pontoReferencia
        meioResidencia
        escola { id nome }
        escolaridadeActual
        classe { id nome }
        classeQueFrequenta { id nome }
        dadosEscolaresCorrectos
      }
      idMembroCrianca
      nome
      nomeEncarregado
      escola { id nome }
      escolaridadeActual
      dataNascimento
      idDaCrianca
      sexo
      dadosEscolarCorrectos
      escolaActual { id nome }
      classe { id codigo nome }
      idade
      dadosEscolaresCorrectos
      informacoesLocalizacao
      classeQueFrequenta { id codigo nome }
      disciplinas {
        disciplina { id nome nivel }
        tipo
        numeroDeFaltas
        trimestre
      }
      observacoes
      anoRegisto
    }
  }`;

  const districtQuery = `query GetDistritos($first: Int) {
    locations(first: $first, type: "D") {
      edges { node { id code name } }
    }
  }`;

  const escolasQuery = `query GetEscolas {
    escolas(ativo: true, orderBy: ["nome"]) {
      edges { node { id nome nivel } }
    }
  }`;

  const classesQuery = `query GetClasses {
    classes(ativo: true, orderBy: ["ordem"]) {
      edges {
        node {
          id codigo nome nivel ordem
          disciplinasAssociadas {
            edges {
              node {
                quantidadeFaltasAceitaveis
                limiteFaltas
                disciplina { id nome nivel quantidadeFaltasAceitaveis }
              }
            }
          }
        }
      }
    }
  }`;

  const disciplinasQuery = `query GetDisciplinas($nivel: DisciplinaNivel) {
    disciplinas(nivel: $nivel, ativo: true, orderBy: ["nome"]) {
      edges { node { id nome nivel quantidadeFaltasAceitaveis } }
    }
  }`;

  // --- Fetch helpers ---
  const fetchDistricts = async () => {
    try {
      const result = await gqlFetch(districtQuery, { first: 100 });
      if (result.data?.locations?.edges) {
        setDistricts(result.data.locations.edges.map(edge => ({ value: edge.node.id, label: edge.node.name })));
      }
    } catch (error) { setDistricts([]); }
  };

  const fetchEscolas = async () => {
    try {
      const result = await gqlFetch(escolasQuery);
      if (result.data?.escolas?.edges) {
        setEscolasAPI(result.data.escolas.edges.map(e => ({ id: e.node.id, nome: e.node.nome, nivel: e.node.nivel })));
      }
    } catch (error) { setEscolasAPI([]); }
  };

  const fetchClasses = async () => {
    try {
      const result = await gqlFetch(classesQuery);
      if (result.data?.classes?.edges) {
        setClassesAPI(result.data.classes.edges.map(c => ({
          id: c.node.id,
          codigo: c.node.codigo,
          nome: c.node.nome,
          nivel: c.node.nivel,
          disciplinasAssociadas: (c.node.disciplinasAssociadas?.edges || [])
            .map(e => e.node)
            .filter(association => association?.disciplina)
            .map(({ disciplina, quantidadeFaltasAceitaveis, limiteFaltas }) => ({
              ...disciplina,
              quantidadeFaltasAceitaveis: quantidadeFaltasAceitaveis
                ?? disciplina.quantidadeFaltasAceitaveis,
              limiteFaltas,
            })),
        })));
      }
    } catch (error) { setClassesAPI([]); }
  };

  const fetchDisciplinas = async () => {
    try {
      const [resBasicas, resAvancadas] = await Promise.all([
        gqlFetch(disciplinasQuery, { nivel: 'BASICA' }),
        gqlFetch(disciplinasQuery, { nivel: 'AVANCADA' }),
      ]);
      if (resBasicas.data?.disciplinas?.edges) {
        setDisciplinasBasicasAPI(resBasicas.data.disciplinas.edges.map(d => ({
          id: d.node.id,
          nome: d.node.nome,
          nivel: d.node.nivel,
          quantidadeFaltasAceitaveis: d.node.quantidadeFaltasAceitaveis,
        })));
      }
      if (resAvancadas.data?.disciplinas?.edges) {
        setDisciplinasAvancadasAPI(resAvancadas.data.disciplinas.edges.map(d => ({
          id: d.node.id,
          nome: d.node.nome,
          nivel: d.node.nivel,
          quantidadeFaltasAceitaveis: d.node.quantidadeFaltasAceitaveis,
        })));
      }
    } catch (error) { console.error('Error fetching disciplinas:', error); }
  };

  // --- Fetch alunos (with optional search) ---
  const fetchAlunos = async (search = "") => {
    try {
      const result = await gqlFetch(alunosListQuery, {
        first: 50,
        ...(search ? { search } : {}),
      });
      if (result.data?.alunos?.edges) {
        setAlunosAPI(result.data.alunos.edges.map(e => e.node));
      }
    } catch (error) { setAlunosAPI([]); }
  };

  // --- Calculate age from date ---
  const calcAge = (dob) => {
    if (!dob) return "";
    const birth = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age >= 0 ? age : "";
  };

  // --- When an Aluno is selected, auto-fill as many fields as possible ---
  const handleAlunoSelect = (event) => {
    const alunoId = event.target.value;
    const aluno = alunosAPI.find(a => a.id === alunoId) || null;
    setSelectedAluno(aluno);
    if (!aluno) {
      setFormData(prev => ({ ...prev, alunoId: "" }));
      return;
    }
    setFormData(prev => ({
      ...prev,
      alunoId: aluno.id,
      idMembro: aluno.idMembroCrianca || prev.idMembro,
      nome: `${aluno.firstName || ""} ${aluno.lastName || ""}`.trim() || prev.nome,
      nomeEncarregado: aluno.nomeEncarregado || prev.nomeEncarregado,
      dataNascimento: aluno.dob || prev.dataNascimento,
      ID_da_crianca: aluno.idDaCrianca || prev.ID_da_crianca,
      sexo: aluno.sexo || prev.sexo,
      escola: aluno.escola?.id || prev.escola,
      escolaridade_actual: aluno.escolaridadeActual || prev.escolaridade_actual,
      classe: aluno.classe?.id || prev.classe,
      classeQueFrequenta: aluno.classeQueFrequenta?.id || prev.classeQueFrequenta,
      dadosEscolaresCorrectos: aluno.dadosEscolaresCorrectos ?? prev.dadosEscolaresCorrectos,
      idade: calcAge(aluno.dob) || prev.idade,
      informacoesLocalizacao: {
        ...prev.informacoesLocalizacao,
        distritoId: aluno.distrito?.id || prev.informacoesLocalizacao.distritoId,
        Localidade: aluno.localidade?.name || prev.informacoesLocalizacao.Localidade,
        pontoReferencia: aluno.pontoReferencia || prev.informacoesLocalizacao.pontoReferencia,
        meioResidencia: aluno.meioResidencia || prev.informacoesLocalizacao.meioResidencia,
      },
    }));
  };

  // --- Load initial data ---
  useEffect(() => {
    if (!canOpenForm) return;
    fetchAlunos();
    fetchDistricts();
    fetchEscolas();
    fetchClasses();
    fetchDisciplinas();

    if (groupId) {
      (async () => {
        try {
          const result = await gqlFetch(viewQuery, { id: groupId });
          const data = result.data?.moduloEducacional;
          if (data) {
            // If there is an aluno link, set selectedAluno for display
            if (data.aluno) {
              setSelectedAluno(data.aluno);
              setAlunosAPI([data.aluno]);
            }

            // Disciplinas from plain list
            const discNodes = data.disciplinas || [];

            setFormData({
              alunoId: data.aluno?.id || "",
              idMembro: data.idMembroCrianca || "",
              nome: data.nome || "",
              nomeEncarregado: data.nomeEncarregado || "",
              escola: data.escola?.id || "",
              escolaridade_actual: data.escolaridadeActual || "",
              dataNascimento: data.dataNascimento || "",
              ID_da_crianca: data.idDaCrianca || "",
              sexo: data.sexo || "",
              dadosEscolaresCorrectos: data.dadosEscolaresCorrectos ?? data.dadosEscolarCorrectos ?? true,
              escolaActual: data.escolaActual?.id || "",
              classe: data.classe?.id || "",
              idade: data.idade || "",
              informacoesLocalizacao: (() => {
                try {
                  return data.informacoesLocalizacao ? JSON.parse(data.informacoesLocalizacao) : {
                    nomeDaRegiao: "", distritoId: "", Localidade: "", nomeEscola: "", pontoReferencia: "", meioResidencia: "",
                  };
                } catch {
                  return { nomeDaRegiao: "", distritoId: "", Localidade: "", nomeEscola: "", pontoReferencia: "", meioResidencia: "" };
                }
              })(),
              classeQueFrequenta: data.classeQueFrequenta?.id || "",
              disciplinasBasicas: discNodes
                .filter(d => d.disciplina?.nivel === 'BASICA')
                .map(d => ({
                  disciplinaId: d.disciplina.id,
                  numeroDeFaltas: d.numeroDeFaltas ?? 0,
                  trimestre: d.trimestre ?? 1,
                })),
              disciplinasAvancadas: discNodes
                .filter(d => d.disciplina?.nivel === 'AVANCADA')
                .map(d => ({
                  disciplinaId: d.disciplina.id,
                  numeroDeFaltas: d.numeroDeFaltas ?? 0,
                  trimestre: d.trimestre ?? 1,
                })),
              observacoes: data.observacoes || "",
              ano: data.anoRegisto || new Date().getFullYear(),
            });
          }
        } catch (e) {
          console.error("Erro ao buscar modulo:", e);
        }
      })();
    }
    // eslint-disable-next-line
  }, [canOpenForm, groupId]);

  // --- Handlers ---
  const handleChange = (field) => (event) => {
    setFormData((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleLocalizacaoChange = (field) => (event) => {
    setFormData((prev) => ({
      ...prev,
      informacoesLocalizacao: { ...prev.informacoesLocalizacao, [field]: event.target.value },
    }));
  };

  const handleDisciplinaToggle = (field, disciplinaId) => (event) => {
    setFormData((prev) => {
      const arr = prev[field] || [];
      if (event.target.checked) {
        return { ...prev, [field]: [...arr, { disciplinaId, numeroDeFaltas: 0, trimestre: 1 }] };
      } else {
        return { ...prev, [field]: arr.filter((d) => d.disciplinaId !== disciplinaId) };
      }
    });
  };

  const handleDisciplinaFaltasChange = (field, disciplinaId, trimestre) => (event) => {
    const numeroDeFaltas = event.target.value === "" ? 0 : Number(event.target.value);
    setFormData((prev) => ({
      ...prev,
      [field]: (prev[field] || []).map(d =>
        d.disciplinaId === disciplinaId && d.trimestre === trimestre
          ? { ...d, numeroDeFaltas }
          : d
      ),
    }));
  };

  const handleDisciplinaTrimestreChange = (field, disciplinaId, trimestreAtual) => (event) => {
    const trimestre = Number(event.target.value);
    setFormData((prev) => ({
      ...prev,
      [field]: (prev[field] || []).map(d =>
        d.disciplinaId === disciplinaId && d.trimestre === trimestreAtual
          ? { ...d, trimestre }
          : d
      ),
    }));
  };

  const handleAddDisciplinaTrimestre = (field, disciplinaId) => () => {
    setFormData((prev) => {
      const entries = prev[field] || [];
      const disciplinaEntries = entries.filter(d => d.disciplinaId === disciplinaId);
      const trimestre = [1, 2, 3].find(
        value => !disciplinaEntries.some(d => d.trimestre === value)
      );
      if (!trimestre) return prev;
      return {
        ...prev,
        [field]: [...entries, { disciplinaId, numeroDeFaltas: 0, trimestre }],
      };
    });
  };

  // --- Mutations ---
  const createMutation = `mutation createModuloEducacional($input: CreateModuloEducacionalMutationInput!) {
    createModuloEducacional(input: $input) { internalId clientMutationId errors { message } }
  }`;
  const updateMutation = `mutation updateModuloEducacional($input: UpdateModuloEducacionalMutationInput!) {
    updateModuloEducacional(input: $input) { internalId clientMutationId errors { message } }
  }`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const attendanceEntries = [
      ...formData.disciplinasBasicas,
      ...formData.disciplinasAvancadas,
    ];
    const seenDisciplineTerms = new Set();
    const hasInvalidAttendance = attendanceEntries.some((entry) => {
      const key = `${entry.disciplinaId}-${entry.trimestre}`;
      const isInvalid = !entry.disciplinaId
        || ![1, 2, 3].includes(entry.trimestre)
        || !Number.isInteger(entry.numeroDeFaltas)
        || entry.numeroDeFaltas < 0
        || seenDisciplineTerms.has(key);
      seenDisciplineTerms.add(key);
      return isInvalid;
    });
    if (hasInvalidAttendance) {
      showError(formatMessage(intl, "prl", "educationalModule.invalidAttendance"));
      return;
    }
    if (isEdit && !formData.nome.trim()) {
      showError(formatMessage(intl, "prl", "educationalModule.nameRequired"));
      return;
    }
    setLoading(true);

    const input = {
      alunoId: formData.alunoId || null,
      idMembroCrianca: formData.idMembro || null,
      nome: formData.nome || null,
      nomeEncarregado: formData.nomeEncarregado || null,
      escolaId: formData.escola || null,
      escolaridadeActual: formData.escolaridade_actual || null,
      dataNascimento: formData.dataNascimento || null,
      idDaCrianca: formData.ID_da_crianca || null,
      sexo: formData.sexo || null,
      dadosEscolaresCorrectos: formData.dadosEscolaresCorrectos ?? true,
      escolaActualId: formData.escolaActual || null,
      classeId: formData.classe || null,
      idade: formData.idade ? parseInt(formData.idade) : null,
      informacoesLocalizacao: JSON.stringify({
        ...formData.informacoesLocalizacao,
        distritoId: decodeId(formData.informacoesLocalizacao.distritoId) || "",
      }),
      classeQueFrequentaId: formData.classeQueFrequenta || null,
      disciplinasBasicas: formData.disciplinasBasicas.map(d => ({
        disciplinaId: d.disciplinaId,
        numeroDeFaltas: d.numeroDeFaltas,
        trimestre: d.trimestre,
      })),
      disciplinasAvancadas: formData.disciplinasAvancadas.map(d => ({
        disciplinaId: d.disciplinaId,
        numeroDeFaltas: d.numeroDeFaltas,
        trimestre: d.trimestre,
      })),
      observacoes: formData.observacoes || null,
      anoRegisto: parseInt(formData.ano) || new Date().getFullYear(),
    };

    const mutation = isEdit ? updateMutation : createMutation;
    const variables = isEdit ? { input: { ...input, id: groupId } } : { input };

    try {
      const result = await gqlFetch(mutation, variables);
      const mutationResult = result.data?.createModuloEducacional || result.data?.updateModuloEducacional;
      const mutationErrors = mutationResult?.errors?.map((error) => error.message).filter(Boolean) ?? [];
      if (result.errors?.length || mutationErrors.length || !mutationResult?.internalId) {
        const errorMsg = mutationErrors.join("; ")
          || result.errors?.[0]?.message
          || "Erro ao salvar. Verifique os dados e tente novamente.";
        showError(errorMsg);
      } else {
        history.push(`/${PRL_ROUTE_EDUCATIONAL_MODULE}`);
      }
    } catch (error) {
      showError('Erro ao salvar: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    history.push(`/${PRL_ROUTE_EDUCATIONAL_MODULE}`);
  };

  const pageTitle = isEdit
    ? "title.editSchoolAttendance"
    : isView
      ? "title.viewSchoolAttendance"
      : "title.createSchoolAttendance";

  const activeClasseId = formData.classeQueFrequenta || formData.classe;
  const activeClasse = classesAPI.find(c => c.id === activeClasseId);
  const assocDisciplinas = activeClasse?.disciplinasAssociadas || [];
  const useClasseFilter = !!activeClasse && assocDisciplinas.length > 0;
  const visibleDisciplinasBasicas = useClasseFilter
    ? assocDisciplinas.filter(d => d.nivel === 'BASICA')
    : disciplinasBasicasAPI;
  const visibleDisciplinasAvancadas = useClasseFilter
    ? assocDisciplinas.filter(d => d.nivel === 'AVANCADA')
    : disciplinasAvancadasAPI;

  const renderDisciplinas = (disciplinas, field, title, nivel) => (
    disciplinas.length > 0 && (
      <Grid item xs={12}>
        <Typography variant="subtitle1">{title}</Typography>
        <FormGroup>
          {disciplinas.map((disciplina) => {
            const entries = (formData[field] || [])
              .filter(item => item.disciplinaId === disciplina.id)
              .sort((a, b) => a.trimestre - b.trimestre);
            const maxFaltas = disciplina.limiteFaltas ?? disciplina.quantidadeFaltasAceitaveis;
            const limitLabel = maxFaltas == null
              ? ""
              : ` — ${formatMessage(intl, "prl", "educationalModule.trimesterLimit")}: ${maxFaltas}`;

            return (
              <div key={disciplina.id} style={{ marginBottom: 16 }}>
                <FormControlLabel
                  control={(
                    <Checkbox
                      color="primary"
                      checked={entries.length > 0}
                      onChange={handleDisciplinaToggle(field, disciplina.id)}
                      disabled={isView}
                    />
                  )}
                  label={`${disciplina.nome} (${nivel})${limitLabel}`}
                />
                {entries.map((entry, index) => (
                  <Grid
                    container
                    spacing={1}
                    alignItems="center"
                    key={`${disciplina.id}-${entry.trimestre}`}
                    style={{ paddingLeft: 32, marginBottom: 8 }}
                  >
                    <Grid item xs={5}>
                      <TextField
                        fullWidth
                        size="small"
                        type="number"
                        label={formatMessage(intl, "prl", "educationalModule.absenceCount")}
                        value={entry.numeroDeFaltas ?? 0}
                        onChange={handleDisciplinaFaltasChange(field, disciplina.id, entry.trimestre)}
                        disabled={isView}
                        inputProps={{ min: 0, step: 1 }}
                      />
                    </Grid>
                    <Grid item xs={5}>
                      <FormControl fullWidth size="small">
                        <InputLabel>{formatMessage(intl, "prl", "educationalModule.trimester")}</InputLabel>
                        <Select
                          value={entry.trimestre}
                          onChange={handleDisciplinaTrimestreChange(field, disciplina.id, entry.trimestre)}
                          label={formatMessage(intl, "prl", "educationalModule.trimester")}
                          disabled={isView}
                        >
                          {[1, 2, 3].map(trimestre => (
                            <MenuItem
                              key={trimestre}
                              value={trimestre}
                              disabled={entries.some(
                                (other, otherIndex) => otherIndex !== index && other.trimestre === trimestre
                              )}
                            >
                              {intl.locale?.startsWith("pt")
                                ? `${trimestre}º ${formatMessage(intl, "prl", "educationalModule.trimester")}`
                                : `${formatMessage(intl, "prl", "educationalModule.trimester")} ${trimestre}`}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                    {index === entries.length - 1 && entries.length < 3 && (
                      <Grid item xs={2}>
                        <Tooltip title={formatMessage(intl, "prl", "educationalModule.addTrimester")}>
                          <span>
                            <IconButton
                              color="primary"
                              onClick={handleAddDisciplinaTrimestre(field, disciplina.id)}
                              disabled={isView}
                              size="small"
                              aria-label={`Adicionar trimestre para ${disciplina.nome}`}
                            >
                              <AddIcon />
                            </IconButton>
                          </span>
                        </Tooltip>
                      </Grid>
                    )}
                  </Grid>
                ))}
              </div>
            );
          })}
        </FormGroup>
      </Grid>
    )
  );

  if (!canOpenForm) {
    return (
      <div className={classes.page}>
        <Paper className={classes.paper}>
          <Typography>{formatMessage(intl, "prl", "permissionDenied")}</Typography>
          <Button onClick={handleBack} style={{ marginTop: 16 }}>
            {formatMessage(intl, "prl", "button.back")}
          </Button>
        </Paper>
      </div>
    );
  }

  return (
    <div className={classes.page}>
      <Helmet title={formatMessage(intl, "prl", pageTitle)} />
      <Paper className={classes.paper}>
        <Button onClick={handleBack}>
          <ChevronLeftIcon fontSize="small" />
          <Typography className={classes.headerTitle}>
            {formatMessage(intl, "prl", pageTitle)}
          </Typography>
        </Button>

        <Divider style={{ margin: "16px 0" }} />

        <form onSubmit={handleSubmit}>
          {/* Section 0: Select Aluno */}
          <div className={classes.formSection}>
            <Typography variant="h6" className={classes.sectionTitle}>
              {formatMessage(intl, "prl", "educationalModule.selectAluno") || "Seleccionar Aluno"}
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={7}>
                <Autocomplete
                  options={alunosAPI}
                  value={selectedAluno}
                  readOnly={isView}
                  label={formatMessage(intl, "prl", "educationalModule.searchAluno") || "Pesquisar Aluno"}
                  placeholder="Nome ou ID (mín. 3 letras)..."
                  getOptionLabel={(a) => {
                    if (!a) return "";
                    const name = `${a.firstName || ""} ${a.lastName || ""}`.trim();
                    const childId = a.idDaCrianca ? ` (${a.idDaCrianca})` : "";
                    return `${name}${childId}`;
                  }}
                  getOptionSelected={(option, val) => option?.id === val?.id}
                  filterOptions={(x) => x}
                  onChange={(newValue) => handleAlunoSelect({ target: { value: newValue?.id || "" } })}
                  onInputChange={(searchString) => fetchAlunos((searchString || "").trim())}
                />
              </Grid>
              {canManageAluno && <Grid item xs={12} sm={1} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Tooltip title={formatMessage(intl, "prl", "button.add") || "Adicionar Aluno"}>
                  <IconButton
                    color="primary"
                    onClick={() => history.push(`/${PRL_ROUTE_ALUNO_FORM}`)}
                    disabled={isView}
                    size="small"
                  >
                    <AddIcon />
                  </IconButton>
                </Tooltip>
              </Grid>}
              <Grid item xs={12} sm={4}>
                <TextField
                  label={formatMessage(intl, "prl", "educationalModule.ano") || "Ano do Registo"}
                  type="number"
                  fullWidth
                  variant="outlined"
                  size="small"
                  value={formData.ano}
                  onChange={handleChange("ano")}
                  disabled={isView}
                  inputProps={{ min: 2000, max: new Date().getFullYear() + 5 }}
                />
              </Grid>
            </Grid>
          </div>

          {/* Section A1: Identification */}
          <div className={classes.formSection}>
            <Typography variant="h6" className={classes.sectionTitle}>A1: Identificação do Aluno</Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField label="ID do Membro/Criança" fullWidth value={formData.idMembro} onChange={handleChange("idMembro")}
                  disabled className={selectedAluno ? classes.autoFilledField : ""} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Nome" fullWidth value={formData.nome} onChange={handleChange("nome")}
                  disabled className={selectedAluno ? classes.autoFilledField : ""} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Encarregado de Educação" fullWidth value={formData.nomeEncarregado} onChange={handleChange("nomeEncarregado")}
                  disabled className={selectedAluno?.nomeEncarregado ? classes.autoFilledField : ""} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth disabled className={selectedAluno?.escola ? classes.autoFilledField : ""}>
                  <InputLabel>Escola</InputLabel>
                  <Select value={formData.escola} onChange={handleChange("escola")} label="Escola" disabled>
                    <MenuItem value="">—</MenuItem>
                    {escolasAPI.map((e) => <MenuItem key={e.id} value={e.id}>{e.nome}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth disabled className={selectedAluno?.escolaridadeActual ? classes.autoFilledField : ""}>
                  <InputLabel>Escolaridade Actual</InputLabel>
                  <Select value={formData.escolaridade_actual} onChange={handleChange("escolaridade_actual")} label="Escolaridade Actual" disabled>
                    <MenuItem value="">—</MenuItem>
                    {escolaridadeList.map((e) => <MenuItem key={e.value} value={e.value}>{e.label}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <PublishedComponent
                  pubRef="core.DatePicker"
                  module="prl"
                  label="Data de Nascimento"
                  value={formData.dataNascimento || ""}
                  onChange={(v) => setFormData((f) => ({ ...f, dataNascimento: v }))}
                  readOnly
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="ID da Criança" fullWidth value={formData.ID_da_crianca} onChange={handleChange("ID_da_crianca")}
                  disabled className={selectedAluno?.idDaCrianca ? classes.autoFilledField : ""} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth disabled className={selectedAluno?.sexo ? classes.autoFilledField : ""}>
                  <InputLabel>Sexo</InputLabel>
                  <Select value={formData.sexo} onChange={handleChange("sexo")} label="Sexo" disabled>
                    <MenuItem value="">—</MenuItem>
                    {sexoList.map((s) => <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Idade" type="number" fullWidth value={formData.idade} onChange={handleChange("idade")}
                  disabled className={selectedAluno?.dob ? classes.autoFilledField : ""} />
              </Grid>
            </Grid>
          </div>

          {/* Section A2: School Data Verification */}
          <div className={classes.formSection}>
            <Typography variant="h6" className={classes.sectionTitle}>A2: Verificação de Dados Escolares</Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={12}>
                <FormControl fullWidth disabled className={selectedAluno?.escolaActual ? classes.autoFilledField : ""}>
                  <InputLabel>Escola Actual</InputLabel>
                  <Select value={formData.escolaActual} onChange={handleChange("escolaActual")} label="Escola Actual" disabled>
                    <MenuItem value="">—</MenuItem>
                    {escolasAPI.map((e) => <MenuItem key={e.id} value={e.id}>{e.nome}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormControl fullWidth disabled className={selectedAluno?.classeQueFrequenta ? classes.autoFilledField : ""}>
                  <InputLabel>Classe que Frequenta</InputLabel>
                  <Select value={formData.classeQueFrequenta} onChange={handleChange("classeQueFrequenta")} label="Classe que Frequenta" disabled>
                    <MenuItem value="">—</MenuItem>
                    {classesAPI.map((c) => <MenuItem key={c.id} value={c.id}>{c.nome}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth disabled className={selectedAluno?.classe ? classes.autoFilledField : ""}>
                  <InputLabel>Classe</InputLabel>
                  <Select value={formData.classe} onChange={handleChange("classe")} label="Classe" disabled>
                    <MenuItem value="">—</MenuItem>
                    {classesAPI.map((c) => <MenuItem key={c.id} value={c.id}>{c.nome}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </div>

          {/* Section A5-A9: Location */}
          <div className={classes.formSection}>
            <Typography variant="h6" className={classes.sectionTitle}>A5-A9: Informações de Localização</Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField label="Nome da Região" fullWidth value={formData.informacoesLocalizacao.nomeDaRegiao} onChange={handleLocalizacaoChange("nomeDaRegiao")} disabled />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth disabled className={selectedAluno?.distrito ? classes.autoFilledField : ""}>
                  <InputLabel>Distrito</InputLabel>
                  <Select value={formData.informacoesLocalizacao.distritoId} onChange={handleLocalizacaoChange("distritoId")} label="Distrito" disabled>
                    <MenuItem value="">—</MenuItem>
                    {districts.map((d) => <MenuItem key={d.value} value={d.value}>{d.label}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Localidade" fullWidth value={formData.informacoesLocalizacao.Localidade} onChange={handleLocalizacaoChange("Localidade")}
                  disabled className={selectedAluno?.localidade ? classes.autoFilledField : ""} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Nome da Escola" fullWidth value={formData.informacoesLocalizacao.nomeEscola} onChange={handleLocalizacaoChange("nomeEscola")} disabled />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Ponto de Referência" fullWidth value={formData.informacoesLocalizacao.pontoReferencia} onChange={handleLocalizacaoChange("pontoReferencia")}
                  disabled className={selectedAluno?.pontoReferencia ? classes.autoFilledField : ""} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField label="Meio Residência" fullWidth value={formData.informacoesLocalizacao.meioResidencia} onChange={handleLocalizacaoChange("meioResidencia")}
                  disabled className={selectedAluno?.meioResidencia ? classes.autoFilledField : ""} />
              </Grid>
            </Grid>
          </div>

          {/* Disciplinas */}
          <div className={classes.formSection}>
            <Typography variant="h6" className={classes.sectionTitle}>Disciplinas</Typography>
            <Grid container spacing={2}>
              {renderDisciplinas(
                visibleDisciplinasBasicas,
                "disciplinasBasicas",
                formatMessage(intl, "prl", "educationalModule.basicSubjects"),
                formatMessage(intl, "prl", "educationalModule.basicLevel")
              )}
              {renderDisciplinas(
                visibleDisciplinasAvancadas,
                "disciplinasAvancadas",
                formatMessage(intl, "prl", "educationalModule.advancedSubjects"),
                formatMessage(intl, "prl", "educationalModule.advancedLevel")
              )}
            </Grid>
          </div>

          {/* Observações */}
          <div className={classes.formSection}>
            <Typography variant="h6" className={classes.sectionTitle}>Observações</Typography>
            <TextField
              fullWidth multiline rows={3}
              label="Anote quaisquer observações"
              value={formData.observacoes}
              onChange={handleChange("observacoes")}
              placeholder="Observações adicionais sobre a assiduidade escolar..."
              disabled={isView}
            />
          </div>

          {/* Submit */}
          {!isView && (
            <div className={classes.buttonContainer}>
              <Button variant="outlined" onClick={handleBack} disabled={loading}>
                {formatMessage(intl, "prl", "button.cancel") || "Cancelar"}
              </Button>
              <Button variant="contained" color="primary" type="submit" startIcon={<SaveIcon />} disabled={loading}>
                {loading
                  ? (formatMessage(intl, "prl", "aluno.saving") || "A guardar...")
                  : (formatMessage(intl, "prl", "button.save") || "Guardar")
                }
              </Button>
            </div>
          )}
        </form>
      </Paper>
    </div>
  );
}

const mapStateToProps = (state) => ({ rights: state.core?.user?.i_user?.rights ?? [] });
export default withModulesManager(injectIntl(withTheme(withStyles(styles)(connect(mapStateToProps)(EducationalModuleFormPage)))));