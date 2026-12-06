import { useState, useEffect } from "react";
import { injectIntl } from "react-intl";
import { connect } from "react-redux";
import { withTheme, withStyles } from "@material-ui/core/styles";
import {
  IconButton, Tooltip, Fab,
  Grid, FormControl, InputLabel, Select, MenuItem, TextField,
} from "@material-ui/core";
import AddIcon from "@material-ui/icons/Add";
import EditIcon from "@material-ui/icons/Edit";
import VisibilityIcon from "@material-ui/icons/Visibility";
import DeleteIcon from "@material-ui/icons/Delete";
import { formatMessage, withModulesManager, Helmet, baseApiUrl, apiHeaders, withTooltip, useToast, useConfirm } from "@stssocialst-stp/fe-core";
import PrlSearcher from "../components/PrlSearcher";
import {
  PRL_ROUTE_EDUCATIONAL_MODULE_FORM,
  RIGHT_ALUNO_MANAGE,
  RIGHT_ATTENDANCE_MANAGE,
  RIGHT_PRL_VIEW,
} from "../constants";

const styles = (theme) => ({
  page: theme.page,
  fab: theme.fab,
  actionIcon: { padding: 4 },
});

function EducationalModulePage(props) {
  const { classes, intl, rights, history } = props;
  const canManageAttendance = rights.includes(RIGHT_ATTENDANCE_MANAGE)
    || rights.includes(RIGHT_ALUNO_MANAGE);
  const canViewAttendance = rights.includes(RIGHT_PRL_VIEW) || canManageAttendance;
  const canDeleteAttendance = rights.includes(RIGHT_ALUNO_MANAGE);

  const [escolasAPI, setEscolasAPI] = useState([]);
  const [classesAPI, setClassesAPI] = useState([]);
  const [filterDistrito, setFilterDistrito] = useState("");
  const [filterLocalidade, setFilterLocalidade] = useState("");
  const [filterAno, setFilterAno] = useState("");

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

  useEffect(() => {
    if (!canViewAttendance) return;
    const fetchEscolas = async () => {
      try {
        const json = await gqlFetch(`query { escolas(ativo: true, orderBy: ["nome"]) { edges { node { id nome distrito { id name } localidade { id name } } } } }`);
        setEscolasAPI(json?.data?.escolas?.edges?.map(e => e.node) ?? []);
      } catch (e) { console.error(e); }
    };
    const fetchClasses = async () => {
      try {
        const json = await gqlFetch(`query { classes(ativo: true, orderBy: ["ordem"]) { edges { node { id nome } } } }`);
        setClassesAPI(json?.data?.classes?.edges?.map(e => e.node) ?? []);
      } catch (e) { console.error(e); }
    };
    fetchEscolas();
    fetchClasses();
  }, [canViewAttendance]); // eslint-disable-line react-hooks/exhaustive-deps

  const query = `query GetModulosEducacionais(
    $first: Int, $offset: Int,
    $search: String,
    $sexo: ModuloEducacionalSexo,
    $escolaId: String,
    $classeQueFrequentaId: String,
    $anoRegisto: Int,
    $distritoId: String,
    $localidadeId: String
  ) {
    modulosEducacionais(
      first: $first
      offset: $offset
      search: $search
      sexo: $sexo
      escolaId: $escolaId
      classeQueFrequentaId: $classeQueFrequentaId
      anoRegisto: $anoRegisto
      distritoId: $distritoId
      localidadeId: $localidadeId
    ) {
      edges {
        node {
          id
          anoRegisto
          aluno {
            id
            firstName
            lastName
            dob
            sexo
            distrito { name }
            localidade { name }
          }
          nome
          idMembroCrianca
          idDaCrianca
          nomeEncarregado
          escola { id nome }
          escolaActual { id nome }
          classe { id nome }
          classeQueFrequenta { id nome }
          dadosEscolaresCorrectos
          disciplinas {
            disciplina { id nome nivel }
            tipo
            numeroDeFaltas
          }
          observacoes
          sexo
          idade
          dataNascimento
        }
      }
      totalCount
    }
  }`;

  const fetchModules = async (params) => {
    let variables = params.variables || {};
    variables = Object.fromEntries(Object.entries(variables).filter(([_, v]) => v !== null && v !== undefined && v !== ""));
    if (!variables.first) variables.first = params.pageSize || 10;
    const filters = params.filters || {};
    const pageSize = params.pageSize || 10;
    const offset = ((params.page || 1) - 1) * pageSize;



    const result = await gqlFetch(query, variables);

    if (result.errors && !result.data) {
      throw new Error(result.errors[0].message);
    }

    const modules = result.data.modulosEducacionais.edges.map(edge => edge.node);
    const mappedData = modules.map(module => {
      const alunoName = module.aluno
        ? `${module.aluno.firstName || ""} ${module.aluno.lastName || ""}`.trim()
        : module.nome || "";

      const discList = module.disciplinas || [];
      const discNames = discList.map(d => d?.disciplina?.nome).filter(Boolean).join(", ");
      const totalAbsences = discList.reduce(
        (total, discipline) => total + (Number(discipline?.numeroDeFaltas) || 0),
        0
      );

      return {
        id: module.id,
        //idAluno: module.idDaCrianca || "",
        name: alunoName || module.nome || "",
        ano: module.anoRegisto || "-",
        escolaActual: module.escolaActual?.nome || "",
        disciplinas: discNames || "-",
        numeroDeFaltas: totalAbsences,
      };
    });
    return mappedData;
  };

  const headers = [
    //"prl.educationalModule.idAluno",
    "prl.educationalModule.name",
    "prl.educationalModule.ano",
    "prl.educationalModule.escolaActual",
    "prl.educationalModule.disciplinas",
    "prl.educationalModule.numeroDeFaltas",
    "emptyLabel",
  ];

  const handleAdd = () => {
    history.push(`/${PRL_ROUTE_EDUCATIONAL_MODULE_FORM}`);
  };

  const handleView = (item) => {
    history.push(`/${PRL_ROUTE_EDUCATIONAL_MODULE_FORM}?id=${item.id}`);
  };

  const handleEdit = (item) => {
    history.push(`/${PRL_ROUTE_EDUCATIONAL_MODULE_FORM}?id=${item.id}&edit=true`);
  };

  const { showSuccess, showError } = useToast();
  const confirm = useConfirm();
  const [refreshKey, setRefreshKey] = useState(0);

  const handleDelete = async (item) => {
    const confirmed = await confirm({
      title: "Eliminar registo",
      message: formatMessage(intl, "prl", "aluno.confirmDelete") || "Tem certeza que deseja eliminar este registo?",
      destructive: true,
    });
    if (!confirmed) return;
    const mutation = `mutation deleteModuloEducacional($input: DeleteModuloEducacionalMutationInput!) {
      deleteModuloEducacional(input: $input) { internalId clientMutationId }
    }`;
    try {
      await gqlFetch(mutation, { input: { id: item.id } });
      showSuccess("Registo eliminado com sucesso.");
      setRefreshKey((k) => k + 1);
    } catch (e) {
      showError(e.message || "Erro ao eliminar registo.");
    }
  };

  const itemFormatters = [
    //(item) => item.idAluno,
    (item) => item.name,
    (item) => item.ano,
    (item) => item.escolaActual,
    (item) => item.disciplinas,
    (item) => item.numeroDeFaltas,
    (item) => (
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <Tooltip title={formatMessage(intl, "prl", "button.view")}>
          <IconButton size="small" className={classes.actionIcon} onClick={() => handleView(item)}>
            <VisibilityIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        {canManageAttendance && (
          <Tooltip title={formatMessage(intl, "prl", "button.edit")}>
            <IconButton size="small" className={classes.actionIcon} onClick={() => handleEdit(item)}>
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
        {canDeleteAttendance && (
          <Tooltip title={formatMessage(intl, "prl", "button.delete")}>
            <IconButton size="small" className={classes.actionIcon} onClick={() => handleDelete(item)}>
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
      </div>
    ),
  ];

  const sorts = [
    ["name", true],
    ["ano", true],
    ["escolaActual", true],
    ["disciplinas", false],
    ["numeroDeFaltas", true],
    null,
  ];

  const FilterPane = (filterProps) => {
    const { filters, onChangeFilters } = filterProps;

    const handleChange = (field) => (event) => {
      const value = event.target.value;
      const newFilters = { ...filters };
      if (value === '' || value == null) delete newFilters[field];
      else newFilters[field] = { value };
      onChangeFilters(newFilters);
    };

    const distritos = [...new Map(
      escolasAPI.filter(e => e.distrito).map(e => [e.distrito.id, e.distrito])
    ).values()];

    const localidades = [...new Map(
      escolasAPI
        .filter(e => e.localidade && (!filterDistrito || e.distrito?.id === filterDistrito))
        .map(e => [e.localidade.id, e.localidade])
    ).values()];

    const escolasFiltradas = escolasAPI.filter(e =>
      (!filterDistrito || e.distrito?.id === filterDistrito) &&
      (!filterLocalidade || e.localidade?.id === filterLocalidade)
    );

    const handleDistritoChange = (event) => {
      const value = event.target.value;
      setFilterDistrito(value);
      setFilterLocalidade("");
      const newFilters = { ...filters };
      delete newFilters.escolaId;
      delete newFilters.localidadeId;
      if (value) newFilters.distritoId = { value };
      else delete newFilters.distritoId;
      onChangeFilters(newFilters);
    };

    const handleLocalidadeChange = (event) => {
      const value = event.target.value;
      setFilterLocalidade(value);
      const newFilters = { ...filters };
      delete newFilters.escolaId;
      if (value) newFilters.localidadeId = { value };
      else delete newFilters.localidadeId;
      onChangeFilters(newFilters);
    };
    return (
      <Grid container spacing={2}>
        <Grid item xs={12} sm={4}>
          <TextField
            fullWidth
            label={formatMessage(intl, "prl", "educationalModule.filterAluno")}
            value={filters.search?.value || ""}
            onChange={handleChange("search")}
            variant="outlined"
            size="small"
          />
        </Grid>
        <Grid item xs={12} sm={4}>
          <FormControl fullWidth size="small" variant="outlined">
            <InputLabel>{formatMessage(intl, "prl", "educationalModule.filterSexo")}</InputLabel>
            <Select
              value={filters.sexo?.value || ""}
              onChange={handleChange("sexo")}
              label={formatMessage(intl, "prl", "educationalModule.filterSexo")}
            >
              <MenuItem value="">{formatMessage(intl, "prl", "filter.all")}</MenuItem>
              <MenuItem value="M">Masculino</MenuItem>
              <MenuItem value="F">Feminino</MenuItem>
              <MenuItem value="I">Indeterminado</MenuItem>
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} sm={4}>
          <FormControl fullWidth size="small" variant="outlined">
            <InputLabel>{formatMessage(intl, "prl", "educationalModule.filterDistrito")}</InputLabel>
            <Select
              value={filterDistrito}
              onChange={handleDistritoChange}
              label={formatMessage(intl, "prl", "educationalModule.filterDistrito")}
            >
              <MenuItem value="">{formatMessage(intl, "prl", "filter.all")}</MenuItem>
              {distritos.map(d => <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>)}
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} sm={4}>
          <FormControl fullWidth size="small" variant="outlined">
            <InputLabel>{formatMessage(intl, "prl", "educationalModule.filterLocalidade")}</InputLabel>
            <Select
              value={filterLocalidade}
              onChange={handleLocalidadeChange}
              label={formatMessage(intl, "prl", "educationalModule.filterLocalidade")}
            >
              <MenuItem value="">{formatMessage(intl, "prl", "filter.all")}</MenuItem>
              {localidades.map(l => <MenuItem key={l.id} value={l.id}>{l.name}</MenuItem>)}
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} sm={4}>
          <FormControl fullWidth size="small" variant="outlined">
            <InputLabel>{formatMessage(intl, "prl", "educationalModule.filterEscola")}</InputLabel>
            <Select
              value={filters.escolaId?.value || ""}
              onChange={handleChange("escolaId")}
              label={formatMessage(intl, "prl", "educationalModule.filterEscola")}
            >
              <MenuItem value="">{formatMessage(intl, "prl", "filter.all")}</MenuItem>
              {escolasFiltradas.map(e => <MenuItem key={e.id} value={e.id}>{e.nome}</MenuItem>)}
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} sm={4}>
          <FormControl fullWidth size="small" variant="outlined">
            <InputLabel>{formatMessage(intl, "prl", "educationalModule.filterClasse")}</InputLabel>
            <Select
              value={filters.classeQueFrequentaId?.value || ""}
              onChange={handleChange("classeQueFrequentaId")}
              label={formatMessage(intl, "prl", "educationalModule.filterClasse")}
            >
              <MenuItem value="">{formatMessage(intl, "prl", "filter.all")}</MenuItem>
              {classesAPI.map(c => <MenuItem key={c.id} value={c.id}>{c.nome}</MenuItem>)}
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} sm={4}>
          <TextField
            fullWidth
            type="number"
            label={formatMessage(intl, "prl", "educationalModule.filterAno")}
            value={filterAno}
            onChange={(e) => {
              const value = e.target.value;
              setFilterAno(value);
              const newFilters = { ...filters };
              if (!value) delete newFilters.anoRegisto;
              else newFilters.anoRegisto = { value };
              onChangeFilters(newFilters);
            }}
            variant="outlined"
            size="small"
            inputProps={{ min: 2000, max: new Date().getFullYear() + 5 }}
          />
        </Grid>
      </Grid>
    );
  };

  return (
    <div className={classes.page}>
      <Helmet title={formatMessage(intl, "prl", "title.educationalModule")} />

      {!canViewAttendance ? (
        <div style={{ margin: 16 }}>{formatMessage(intl, "prl", "permissionDenied")}</div>
      ) : (
        <>
          <PrlSearcher
            key={refreshKey}
            FilterPane={FilterPane}
            headers={headers}
            itemFormatters={itemFormatters}
            sorts={sorts}
            fetch={fetchModules}
            rights={rights}
          />
          {canManageAttendance && withTooltip(
        <div className={classes.fab}>
          <Fab color="primary" onClick={handleAdd}>
            <AddIcon />
          </Fab>
        </div>,
        formatMessage(intl, "prl", "button.add")
          )}
        </>
      )}
    </div>
  );
}

const mapStateToProps = (state) => ({ rights: state.core?.user?.i_user?.rights ?? [] });
export default withModulesManager(injectIntl(withTheme(withStyles(styles)(connect(mapStateToProps)(EducationalModulePage)))));
